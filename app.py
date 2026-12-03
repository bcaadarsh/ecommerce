import os
import sqlite3
import math
from flask import Flask, render_template, request, jsonify, session, redirect, url_for
from database import (
    get_db_connection,
    init_db,
    save_new_order,
    get_order_by_id_or_invoice,
    update_order_status_db
)


from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
TEMPLATES_DIR = BASE_DIR / "templates"
STATIC_DIR = BASE_DIR / "static"
DATABASE_PATH = BASE_DIR / "ecommerce.db"

load_dotenv(BASE_DIR / ".env")

secret_key = os.getenv("SECRET_KEY")

if not secret_key or len(secret_key) < 32:
    raise RuntimeError("A valid SECRET_KEY is required.")

app = Flask(
    __name__,
    template_folder=str(TEMPLATES_DIR),
    static_folder=str(STATIC_DIR)
)

app.config.update(
    SECRET_KEY=secret_key,
    DEBUG=False,
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=False,
    MAX_CONTENT_LENGTH=5 * 1024 * 1024
)


@app.before_request
def restrict_unverified_routes():
    # Allow only health checks from external devices.
    if request.remote_addr not in ("127.0.0.1", "::1"):
        if request.method != "GET" or request.endpoint != "health_check":
            return jsonify({
                "success": False,
                "message": "Access restricted."
            }), 403

    # Approved development routes.
    allowed_routes = {
        "home",
        "about_page",
        "products_page",
        "cart_page",
        "track_page",
        "login_page",
        "account_page",
        "static",
        "health_check",
        "login_chemist",
        "logout_chemist",
        "get_current_user",
        "demo_product_api",
        "demo_product_photo_api",
        "demo_catalogue_api",
        "customer_demo_catalogue_api",
        "customer_demo_photo_api",
    }

    if request.endpoint not in allowed_routes:
        return jsonify({
            "success": False,
            "message": "This feature is under development."
        }), 503

def validate_demo_price(value):
    from decimal import Decimal, InvalidOperation

    try:
        price = Decimal(str(value))

        if not price.is_finite():
            raise ValueError("Invalid price.")

        if price <= 0:
            raise ValueError("Price must be greater than zero.")

        if price > Decimal("1000000"):
            raise ValueError("Price exceeds the allowed limit.")

        if price != price.quantize(Decimal("0.01")):
            raise ValueError("Maximum two decimal places allowed.")

        return int(price * 100)

    except (InvalidOperation, TypeError) as error:
        raise ValueError("Invalid price format.") from error


def prepare_demo_image(image_bytes):
    from io import BytesIO
    from PIL import Image, ImageOps

    if not image_bytes:
        raise ValueError("Image is required.")

    if len(image_bytes) > 5 * 1024 * 1024:
        raise ValueError("Image exceeds 5 MB.")

    try:
        with Image.open(BytesIO(image_bytes)) as image:

            # Validate image format.
            if image.format not in ("JPEG", "PNG", "WEBP"):
                raise ValueError("Unsupported image format.")

            # Limit decoded image size.
            if image.width * image.height > 12_000_000:
                raise ValueError("Image resolution is too large.")

            # Correct camera orientation.
            image = ImageOps.exif_transpose(image)

            # Resize while preserving aspect ratio.
            image.thumbnail(
                (1000, 1000),
                Image.Resampling.LANCZOS
            )

            # Use a white background for transparent images.
            image = image.convert("RGBA")
            background = Image.new(
                "RGB", image.size, "white"
            )
            background.paste(image, mask=image.getchannel("A"))

            # Compress image.
            output = BytesIO()

            background.save(
                output,
                format="JPEG",
                quality=85,
                optimize=True
            )

            return output.getvalue()

    except (OSError, Image.DecompressionBombError) as error:
        raise ValueError("Invalid image file.") from error


def save_demo_product_image(image_bytes, source_row=239):
    validate_demo_product_id(source_row)
    from pathlib import Path
    from uuid import uuid4

    image = prepare_demo_image(image_bytes)

    if not isinstance(image, bytes):
        raise ValueError("Unexpected image format.")

    root = Path(DATABASE_PATH).resolve().parent
    folder = root / "uploads" / "demo_products"
    folder.mkdir(parents=True, exist_ok=True)

    filename = f"product_{source_row}_{uuid4().hex}.jpg"
    destination = folder / filename

    relative_path = destination.relative_to(root).as_posix()

    conn = get_db_connection()

    try:
        with conn:
            conn.execute("BEGIN IMMEDIATE")

            old = conn.execute("""
                SELECT image_path FROM demo_catalogue
                WHERE source_row = ?
            """, (source_row,)).fetchone()

            if old is None:
                raise ValueError("Demo product not found.")

            destination.write_bytes(image)

            conn.execute("""
                UPDATE demo_catalogue
                SET image_path = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE source_row = ?
            """, (
                relative_path,
                source_row
            ))

    except Exception:
        destination.unlink(missing_ok=True)
        raise

    finally:
        conn.close()

    return {
        "success": True,
        "image_path": relative_path
    }



def validate_demo_product_id(source_row):
    if type(source_row) is not int or not 237 <= source_row <= 250:
        raise ValueError("Invalid demo product ID.")

    return source_row


def selected_demo_product_id():
    values = request.args.getlist("id")

    if not values:
        return 239

    allowed = {str(i) for i in range(237, 251)}

    if len(values) != 1 or values[0] not in allowed:
        raise ValueError("Invalid demo product ID.")

    return int(values[0])


def get_demo_product(source_row=239):
    validate_demo_product_id(source_row)
    conn = get_db_connection()

    try:
        result = conn.execute("""
            SELECT source_row, name, pack, mrp, rate,
                   description, image_path, company,
                   stock_quantity, scheme, updated_at
            FROM demo_catalogue
            WHERE source_row = ?
        """, (source_row,))

        row = result.fetchone()

        if row is None:
            raise ValueError("Product not found.")

        fields = [column[0] for column in result.description]

        return dict(zip(fields, row))

    finally:
        conn.close()


def save_demo_product_details(data, source_row=239):
    validate_demo_product_id(source_row)
    mrp = validate_demo_price(data["mrp"])
    rate = validate_demo_price(data["rate"])

    if rate > mrp:
        raise ValueError("Rate cannot exceed MRP.")

    updates = {
        "mrp": mrp / 100,
        "rate": rate / 100
    }

    fields = {
        "company": 150,
        "pack": 100,
        "description": 2000,
        "scheme": 200
    }

    for field, limit in fields.items():
        if field in data:
            value = data[field]

            if not isinstance(value, str):
                raise ValueError("Invalid " + field)

            value = value.strip()

            if len(value) > limit:
                raise ValueError(field + " is too long.")

            updates[field] = value or None

    if "stock_quantity" in data:
        stock = data["stock_quantity"]

        if stock == "":
            updates["stock_quantity"] = None

        elif (
            isinstance(stock, str)
            and stock.isascii()
            and stock.isdigit()
            and len(stock) <= 7
            and int(stock) <= 1000000
        ):
            updates["stock_quantity"] = int(stock)

        else:
            raise ValueError("Invalid stock quantity.")

    assignments = ", ".join(
        field + " = ?" for field in updates
    )

    conn = get_db_connection()

    try:
        with conn:
            result = conn.execute(
                "UPDATE demo_catalogue SET "
                + assignments
                + ", updated_at = CURRENT_TIMESTAMP "
                + "WHERE source_row = ?",
                tuple(updates.values())
                + (source_row,)
            )

            if result.rowcount != 1:
                raise ValueError("Demo product not found.")

    finally:
        conn.close()


def save_demo_product_rate(mrp, rate):
    mrp_paise = validate_demo_price(mrp)
    rate_paise = validate_demo_price(rate)

    if rate_paise > mrp_paise:
        raise ValueError("Rate cannot exceed MRP.")

    conn = get_db_connection()

    try:
        with conn:
            result = conn.execute("""
                UPDATE demo_catalogue
                SET mrp = ?,
                    rate = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE source_row = 239
                AND name = ?
            """, (
                mrp_paise / 100,
                rate_paise / 100,
                "PAREE PAD REGULAR ( 25)"
            ))

            if result.rowcount != 1:
                raise ValueError("Demo product not found.")

        return {
            "success": True,
            "message": "Product rate saved."
        }

    finally:
        conn.close()

@app.route("/api/health")
def health_check():
    try:
        database_uri = DATABASE_PATH.as_uri() + "?mode=ro"

        with sqlite3.connect(database_uri, uri=True) as conn:
            conn.execute("SELECT 1")

        return jsonify({
            "success": True,
            "backend": "connected",
            "database": "connected",
            "mode": "development"
        })

    except sqlite3.Error:
        app.logger.exception("Database check failed")

        return jsonify({
            "success": False,
            "message": "Database unavailable."
        }), 503

# -------------------------------------------------------------
# Frontend Page Routes
# -------------------------------------------------------------

@app.route('/')
@app.route('/index.html')
def home():
    return render_template('index.html')

@app.route('/products')
@app.route('/product.html')
@app.route('/templates/product.html')
def products_page():
    return render_template('product.html')

@app.route('/cart')
@app.route('/cart.html')
@app.route('/templates/cart.html')
def cart_page():
    return render_template('cart.html')

@app.route('/track')
@app.route('/track.html')
@app.route('/templates/track.html')
def track_page():
    order_id = request.args.get('id', '')
    return render_template('track.html', initial_id=order_id)

@app.route('/about')
@app.route('/about.html')
@app.route('/templates/about.html')
def about_page():
    return render_template('about.html')

@app.route('/login')
@app.route('/login.html')
@app.route('/templates/login.html')
def login_page():
    return render_template('login.html')

@app.route('/account')
@app.route('/account.html')
@app.route('/templates/account.html')
def account_page():
    return render_template('account.html')

@app.route('/admin')
@app.route('/admin.html')
@app.route('/templates/admin.html')
def admin_page():
    return render_template('admin.html')

@app.route('/invoice/<order_id>')
def view_invoice(order_id):
    order = get_order_by_id_or_invoice(order_id)
    if not order:
        return "<h3 style='font-family:sans-serif;padding:30px;color:#ef4444;'>Order / Invoice not found</h3>", 404
    return render_template('invoice.html', order=order)

# -------------------------------------------------------------
# Product REST APIs
# -------------------------------------------------------------

@app.route('/api/products', methods=['GET'])
def get_products():
    category = request.args.get('category', 'all')
    search = request.args.get('search', '').lower().strip()

    conn = get_db_connection()
    cursor = conn.cursor()

    query = "SELECT * FROM products WHERE 1=1"
    params = []

    if category != 'all':
        query += " AND category = ?"
        params.append(category)

    if search:
        query += " AND (LOWER(name) LIKE ? OR LOWER(description) LIKE ? OR LOWER(pack) LIKE ?)"
        term = f"%{search}%"
        params.extend([term, term, term])

    query += " ORDER BY name ASC"

    cursor.execute(query, params)
    rows = [dict(row) for row in cursor.fetchall()]
    conn.close()

    return jsonify({"success": True, "products": rows})

@app.route('/api/products', methods=['POST'])
def add_product():
    data = request.get_json() or {}
    product_id = data.get('id', '').strip()
    name = data.get('name', '').strip()
    pack = data.get('pack', '').strip()
    try:
        mrp = float(data.get('mrp', 0))
        price = float(data.get('price', 0))
    except (TypeError, ValueError):
        return jsonify({"success": False, "message": "MRP and price must be valid numbers."}), 400
    category = data.get('category', 'general-otc').strip()
    brand = data.get('brand', 'other').strip()
    desc = data.get('desc', '').strip()

    if not product_id or not name:
        return jsonify({"success": False, "message": "Product ID and Name are required."}), 400
    if not math.isfinite(mrp) or not math.isfinite(price) or mrp < 0 or price <= 0:
        return jsonify({"success": False, "message": "MRP must be zero or more and price must be greater than zero."}), 400

    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute('''
            INSERT INTO products (id, name, pack, mrp, price, category, brand, description, in_stock)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
        ''', (product_id, name, pack, mrp, price, category, brand, desc))
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"success": False, "message": "Product ID already exists."}), 400

    conn.close()
    return jsonify({"success": True, "message": "Product added successfully!"})

@app.route('/api/products/<product_id>', methods=['PUT'])
def update_product(product_id):
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    pack = data.get('pack', '').strip()
    try:
        mrp = float(data.get('mrp', 0))
        price = float(data.get('price', 0))
    except (TypeError, ValueError):
        return jsonify({"success": False, "message": "MRP and price must be valid numbers."}), 400
    category = data.get('category', 'general-otc').strip()
    desc = data.get('desc', '').strip()
    try:
        in_stock = int(data.get('in_stock', 1))
    except (TypeError, ValueError):
        return jsonify({"success": False, "message": "Stock status must be 0 or 1."}), 400

    if not name:
        return jsonify({"success": False, "message": "Product name is required."}), 400
    if not math.isfinite(mrp) or not math.isfinite(price) or mrp < 0 or price <= 0:
        return jsonify({"success": False, "message": "MRP must be zero or more and price must be greater than zero."}), 400
    if in_stock not in (0, 1):
        return jsonify({"success": False, "message": "Stock status must be 0 or 1."}), 400

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        UPDATE products
        SET name = ?, pack = ?, mrp = ?, price = ?, category = ?, description = ?, in_stock = ?
        WHERE id = ?
    ''', (name, pack, mrp, price, category, desc, in_stock, product_id))
    conn.commit()
    conn.close()

    return jsonify({"success": True, "message": "Product updated successfully!"})

@app.route('/api/products/<product_id>', methods=['DELETE'])
def delete_product(product_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('DELETE FROM products WHERE id = ?', (product_id,))
    conn.commit()
    conn.close()
    return jsonify({"success": True, "message": "Product deleted successfully!"})

# -------------------------------------------------------------
# Order Placement & Tracking APIs
# -------------------------------------------------------------

@app.route('/api/orders', methods=['POST'])
def place_order():
    data = request.get_json() or {}
    shop_name = data.get('shop_name', '').strip()
    phone = data.get('phone', '').strip()
    items = data.get('items', [])

    if not shop_name or not phone:
        return jsonify({"success": False, "message": "Shop name and phone number are required."}), 400

    if not items or len(items) == 0:
        return jsonify({"success": False, "message": "Your cart is empty."}), 400

    if 'user_id' in session:
        data['user_id'] = session['user_id']

    order_id = save_new_order(data)
    return jsonify({
        "success": True,
        "message": "Order placed successfully!",
        "order_id": order_id
    })

@app.route('/api/orders/<identifier>', methods=['GET'])
def get_order_tracking(identifier):
    order = get_order_by_id_or_invoice(identifier)
    if not order:
        return jsonify({"success": False, "message": "Order not found with provided ID or Invoice."}), 404

    status_map = {
        'Placed': 1,
        'Packed': 2,
        'Dispatched': 3,
        'Delivered': 4
    }
    current_step = status_map.get(order.get('status', 'Placed'), 1)

    return jsonify({
        "success": True,
        "order": order,
        "current_step": current_step
    })

# -------------------------------------------------------------
# Admin APIs
# -------------------------------------------------------------

@app.route('/api/admin/orders', methods=['GET'])
def get_admin_orders():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        SELECT * FROM orders ORDER BY created_at DESC
    ''')
    orders = [dict(row) for row in cursor.fetchall()]

    for order in orders:
        cursor.execute('SELECT * FROM order_items WHERE order_id = ?', (order['id'],))
        order['items'] = [dict(r) for r in cursor.fetchall()]

    conn.close()
    return jsonify({"success": True, "orders": orders})

@app.route('/api/admin/orders/<order_id>/status', methods=['POST'])
def update_order_status(order_id):
    data = request.get_json() or {}
    new_status = data.get('status')
    notes = data.get('notes', '')

    valid_statuses = ['Placed', 'Packed', 'Dispatched', 'Delivered']
    if new_status not in valid_statuses:
        return jsonify({"success": False, "message": "Invalid status."}), 400

    success, invoice_no = update_order_status_db(order_id, new_status, notes)
    if not success:
        return jsonify({"success": False, "message": "Order not found."}), 404

    return jsonify({
        "success": True,
        "message": f"Order status updated to {new_status}!",
        "invoice_no": invoice_no,
        "status": new_status
    })

# -------------------------------------------------------------

from werkzeug.security import check_password_hash
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

limiter = Limiter(
    key_func=get_remote_address,
    app=app,
    storage_uri="memory://"
)

DEMO_PHONE = "0000000000"
DEMO_PASSWORD_HASH = os.getenv("DEMO_PASSWORD_HASH", "")


def same_origin_request():
    allowed_origins = {
        "http://127.0.0.1:5000",
        "http://localhost:5000"
    }

    return request.headers.get("Origin") in allowed_origins


@app.errorhandler(429)
def too_many_requests(error):
    return jsonify({
        "success": False,
        "message": "Too many attempts. Try again later."
    }), 429


@app.route("/api/auth/login", methods=["POST"])
@limiter.limit("5 per minute")
def login_chemist():
    if not same_origin_request():
        return jsonify({
            "success": False,
            "message": "Invalid request origin."
        }), 403

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "message": "Invalid request."
        }), 400

    phone = data.get("phone", "")
    password = data.get("password", "")

    if not isinstance(phone, str) or not isinstance(password, str):
        return jsonify({
            "success": False,
            "message": "Invalid credentials."
        }), 400

    if not password or len(password) > 128:
        return jsonify({
            "success": False,
            "message": "Invalid password."
        }), 400

    if not DEMO_PASSWORD_HASH:
        return jsonify({
            "success": False,
            "message": "Demo account is not configured."
        }), 503

    valid_password = check_password_hash(
        DEMO_PASSWORD_HASH,
        password
    )

    if phone != DEMO_PHONE or not valid_password:
        return jsonify({
            "success": False,
            "message": "Invalid phone number or password."
        }), 401

    session.clear()
    session["demo_authenticated"] = True

    return jsonify({
        "success": True,
        "message": "Demo login successful."
    })


@app.route("/api/auth/logout", methods=["POST"])
def logout_chemist():
    if not same_origin_request():
        return jsonify({
            "success": False,
            "message": "Invalid request origin."
        }), 403

    session.clear()

    return jsonify({
        "success": True,
        "message": "Logged out successfully."
    })




@app.route("/api/demo/product/photo", methods=["GET", "POST"])
def demo_product_photo_api():
    from pathlib import Path
    from flask import send_file
    import re

    if not session.get("demo_authenticated"):
        return jsonify({
            "success": False,
            "message": "Login required."
        }), 401


    try:
        source_row = selected_demo_product_id()
        product = get_demo_product(source_row)

    except ValueError as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 400

    if request.method == "GET":
        return send_demo_product_photo(source_row, product)

    if not same_origin_request():
        return jsonify({
            "message": "Invalid request origin."
        }), 403

    if request.content_length is None or request.content_length > 6 * 1024 * 1024:
        return jsonify({
            "message": "Upload too large."
        }), 413

    image = request.files.get("photo")

    if image is None:
        return jsonify({
            "message": "Photo required."
        }), 400

    try:
        result = save_demo_product_image(
            image.read(5 * 1024 * 1024 + 1), source_row
        )
        return jsonify(result)

    except ValueError as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 400




def send_demo_product_photo(source_row, product):
    from pathlib import Path
    from flask import send_file
    import re

    image_path = product.get("image_path")

    if not image_path:
        return jsonify({
            "message": "No photo uploaded."
        }), 404

    root = Path(DATABASE_PATH).resolve().parent
    folder = (root / "uploads" / "demo_products").resolve()
    photo = (root / image_path).resolve()

    if (
        photo.parent != folder
        or not re.fullmatch(rf"product_{source_row}_[a-f0-9]{{32}}[.]jpg", photo.name)
        or not photo.is_file()
    ):
        return jsonify({
            "message": "Photo not found."
        }), 404

    return send_file(photo, mimetype="image/jpeg", max_age=0)



@app.route("/api/demo/customer/photo", methods=["GET"])
def customer_demo_photo_api():
    if request.remote_addr not in ("127.0.0.1", "::1"):
        return jsonify({
            "message": "Local development only."
        }), 403

    if not request.args.getlist("id"):
        return jsonify({
            "message": "Product ID required."
        }), 400

    try:
        source_row = selected_demo_product_id()
        product = get_demo_product(source_row)

    except ValueError as error:
        return jsonify({
            "message": str(error)
        }), 400

    return send_demo_product_photo(source_row, product)


@app.route("/api/demo/customer/catalogue", methods=["GET"])
def customer_demo_catalogue_api():
    if request.remote_addr not in ("127.0.0.1", "::1"):
        return jsonify({
            "message": "Local development only."
        }), 403

    conn = get_db_connection()

    try:
        result = conn.execute("""
            SELECT source_row, name, company, pack,
                   mrp, rate, stock_quantity, description,
                   CASE
                       WHEN image_path IS NULL
                         OR TRIM(image_path) = ''
                       THEN 0 ELSE 1
                   END AS has_photo
            FROM demo_catalogue
            WHERE source_row BETWEEN 237 AND 250
            ORDER BY name, source_row
        """)

        fields = [
            column[0] for column in result.description
        ]

        products = [
            dict(zip(fields, row))
            for row in result.fetchall()
        ]

        return jsonify({
            "success": True,
            "total": len(products),
            "products": products
        })

    finally:
        conn.close()


@app.route("/api/demo/catalogue", methods=["GET"])
def demo_catalogue_api():
    if not session.get("demo_authenticated"):
        return jsonify({
            "success": False,
            "message": "Login required."
        }), 401

    conn = get_db_connection()

    try:
        result = conn.execute("""
            SELECT source_row, name, pack, mrp,
                   rate, stock_quantity, company,
                   CASE
                       WHEN image_path IS NULL
                         OR TRIM(image_path) = ''
                       THEN 0 ELSE 1
                   END AS has_photo
            FROM demo_catalogue
            WHERE source_row BETWEEN 237 AND 250
            ORDER BY name
        """)

        fields = [
            column[0] for column in result.description
        ]

        products = [
            dict(zip(fields, row))
            for row in result.fetchall()
        ]

        return jsonify({
            "success": True,
            "total": len(products),
            "products": products
        })

    finally:
        conn.close()


@app.route("/api/demo/product", methods=["GET", "PUT"])
def demo_product_api():
    if not session.get("demo_authenticated"):
        return jsonify({
            "success": False,
            "message": "Login required."
        }), 401


    try:
        source_row = selected_demo_product_id()
        product = get_demo_product(source_row)

    except ValueError as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 400

    if request.method == "GET":
        return jsonify({
            "success": True,
            "product": get_demo_product(source_row)
        })

    if not same_origin_request():
        return jsonify({
            "success": False,
            "message": "Invalid request origin."
        }), 403

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "message": "Invalid data."
        }), 400

    if not isinstance(data.get("mrp"), str) or not isinstance(data.get("rate"), str):
        return jsonify({
            "success": False,
            "message": "Invalid price format."
        }), 400

    try:
        save_demo_product_details(data, source_row)

        return jsonify({
            "success": True,
            "message": "Changes saved successfully.",
            "product": get_demo_product(source_row)
        })

    except ValueError as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 400


@app.route("/api/auth/current-user", methods=["GET"])
def get_current_user():
    if not session.get("demo_authenticated"):
        return jsonify({
            "authenticated": False
        })

    return jsonify({
        "authenticated": True,
        "user": {
            "id": "demo",
            "shop_name": "Demo Store",
            "owner_name": "Demo User",
            "phone": DEMO_PHONE
        },
        "orders": []
    })


@app.route("/api/auth/register", methods=["POST"])
def register_chemist():
    return jsonify({
        "success": False,
        "message": "Registration is currently disabled."
    }), 503

# -------------------------------------------------------------
# Contact & Enquiries API
# -------------------------------------------------------------

@app.route('/api/enquiries', methods=['POST'])
def submit_enquiry():
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    phone = data.get('phone', '').strip()
    email = data.get('email', '').strip()
    user_type = data.get('user_type', 'General').strip()
    message = data.get('message', '').strip()

    if not name or not phone or not message:
        return jsonify({"success": False, "message": "Please enter name, phone, and message."}), 400

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO enquiries (name, phone, email, user_type, message)
        VALUES (?, ?, ?, ?, ?)
    ''', (name, phone, email, user_type, message))
    conn.commit()
    conn.close()

    return jsonify({"success": True, "message": "Enquiry submitted successfully!"})

@app.route('/api/admin/enquiries', methods=['GET'])
def get_admin_enquiries():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM enquiries ORDER BY created_at DESC')
    enquiries = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return jsonify({"success": True, "enquiries": enquiries})

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=5000,
        debug=False
    )