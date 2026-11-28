import sqlite3
import os
import datetime
import random

DB_PATH = os.path.join(os.path.dirname(__file__), 'ecommerce.db')

def get_db_connection():
    conn = sqlite3.connect(DB_PATH, timeout=5.0)
    conn.row_factory = sqlite3.Row

    # Enforce database relationships.
    conn.execute("PRAGMA foreign_keys = ON")

    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()

    # Users / Chemists Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            shop_name TEXT NOT NULL,
            owner_name TEXT NOT NULL,
            phone TEXT UNIQUE NOT NULL,
            email TEXT,
            password TEXT NOT NULL,
            dl_number TEXT,
            gst_number TEXT,
            address TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Products Catalog Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS products (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            pack TEXT,
            mrp REAL DEFAULT 0,
            price REAL NOT NULL,
            category TEXT NOT NULL,
            brand TEXT DEFAULT 'other',
            description TEXT,
            in_stock INTEGER DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Orders Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS orders (
            id TEXT PRIMARY KEY,
            user_id INTEGER,
            shop_name TEXT NOT NULL,
            phone TEXT NOT NULL,
            email TEXT,
            address TEXT,
            subtotal REAL NOT NULL,
            gst_amount REAL NOT NULL,
            grand_total REAL NOT NULL,
            status TEXT DEFAULT 'Placed',
            invoice_no TEXT,
            invoice_date TEXT,
            tracking_notes TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    ''')

    # Order Line Items Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS order_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id TEXT NOT NULL,
            product_id TEXT,
            product_name TEXT NOT NULL,
            price REAL NOT NULL,
            qty INTEGER NOT NULL,
            line_total REAL NOT NULL,
            FOREIGN KEY (order_id) REFERENCES orders(id)
        )
    ''')

    # Customer Enquiries Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS enquiries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            phone TEXT NOT NULL,
            email TEXT,
            user_type TEXT,
            message TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    conn.commit()

    # Seed products if empty
    cursor.execute('SELECT COUNT(*) FROM products')
    count = cursor.fetchone()[0]

    if count == 0:
        seed_initial_products(conn)

    conn.close()

def seed_initial_products(conn):
    cursor = conn.cursor()
    products = [
        # Tablets
        ("TAB001", "ACEMED-SERA SP", "1×30", 119.0, 13.0, "tablets", "other", "Serra-based anti-inflammatory tablet."),
        ("TAB002", "ACEEPAR-M", "30×2×10", 94.0, 7.5, "tablets", "other", "Pain and inflammation relief tablet."),
        ("TAB003", "ACRCLODOL-SP (Medley)", "20×10", 119.2, 12.5, "tablets", "medley", "Aceclofenac + Paracetamol + Serratio."),
        ("TAB004", "AXI VER-SP (15 Serra)", "20×10", 130.0, 13.0, "tablets", "other", "Anti-inflammatory with serratiopeptidase."),
        ("TAB005", "ACEFEN-PLUS (GPP)", "20×10", 77.0, 8.5, "tablets", "gpp", "Pain relief combination (GPP)."),
        ("TAB006", "ALMOX-CV 625 (Alkem)", "1×10", 204.68, 75.0, "tablets", "alkem", "Amoxicillin + Clavulanic acid."),
        ("TAB007", "AMOXYCLAV 625 (Abbott)", "1×3×10", 204.93, 90.0, "tablets", "abbott", "Amoxiclav antibiotic tablet."),
        ("TAB008", "B-MOX Capsule", "1×20", 40.2, 19.0, "tablets", "other", "Amoxicillin capsule."),
        ("TAB009", "C.T.Z Tablet", "1×5×20", 21.0, 6.5, "tablets", "other", "Cetirizine antiallergic tablet."),
        ("TAB010", "D Cold Total", "4×6", 102.8, 72.0, "tablets", "other", "Cold-relief combination tablet."),

        # Syrups & Tonics
        ("SYP001", "ARISTODRYL Syrup", "100 ml", 129.0, 17.0, "syrup-tonic", "aristo", "Cough & allergy relief syrup."),
        ("SYP002", "ARISTO Ventilex", "100 ml", 124.0, 24.0, "syrup-tonic", "aristo", "Bronchodilator cough syrup."),
        ("SYP003", "CETEREST Cold DS (Aristo)", "60 ml", 90.0, 18.0, "syrup-tonic", "aristo", "Cold & cough syrup (double strength)."),
        ("SYP004", "COLDMINE Syrup (Leeford)", "60 ml", 75.0, 16.5, "syrup-tonic", "other", "Cold relief syrup."),
        ("SYP005", "GACINO MPS (Orange/Mint)", "170 ml", 130.0, 25.0, "syrup-tonic", "other", "Antacid & anti-gas suspension."),
        ("SYP006", "HEMPUSHPA (Small)", "170 ml", 278.0, 205.0, "syrup-tonic", "other", "Female health tonic (small pack)."),
        ("SYP007", "SACHI SAHELI", "205 ml", 215.0, 155.0, "syrup-tonic", "other", "Women’s health tonic."),
        ("SYP008", "Cypro-L Syrup (Parth)", "200 ml", 125.0, 31.0, "syrup-tonic", "other", "Cyproheptadine + Lysine appetite tonic."),

        # General / OTC
        ("OTC001", "BONNE Bottle (40)", "150 ml", 40.0, 28.0, "general-otc", "other", "Baby feeding bottle size 40."),
        ("OTC002", "BONNE Bottle (50)", "250 ml", 50.0, 35.0, "general-otc", "other", "Baby feeding bottle size 50."),
        ("OTC003", "B-TEX White Ointment", "14 g", 30.0, 23.0, "general-otc", "other", "Skin ointment for itching."),
        ("OTC004", "PET SAFA (Big)", "120 g", 106.0, 88.0, "general-otc", "other", "Herbal laxative powder (big)."),
        ("OTC005", "PET SAFA (Small)", "60 g", 60.0, 45.0, "general-otc", "other", "Herbal laxative powder (small)."),
        ("OTC006", "KAYAM Churna (Big)", "100 g", 99.0, 82.0, "general-otc", "other", "Laxative powder big pack."),
        ("OTC007", "KAYAM Churna (Small)", "50 g", 55.0, 42.0, "general-otc", "other", "Laxative powder small pack."),
        ("OTC008", "VICKS VapoRub 5 ml", "5 ml", 24.0, 18.5, "general-otc", "other", "Cold balm 5 ml."),
        ("OTC009", "VICKS VapoRub 10 ml", "10 ml", 45.0, 37.0, "general-otc", "other", "Cold balm 10 ml."),
        ("OTC010", "VICKS BabyRub 10 ml", "10 ml", 55.0, 43.0, "general-otc", "other", "Gentle rub for babies."),

        # Pain Relief
        ("PAIN001", "ATTACK Gel (GPP)", "30 g", 114.75, 28.0, "pain-relief", "gpp", "Topical pain relief gel."),
        ("PAIN002", "SUMO Gel (Alkem)", "15 g", 66.0, 19.5, "pain-relief", "alkem", "Pain relief gel."),
        ("PAIN003", "SUMO Spray (Medium)", "35 g", 136.0, 75.0, "pain-relief", "alkem", "Topical pain relief spray (medium)."),
        ("PAIN004", "SUMO Spray (Small)", "20 g", 90.0, 48.0, "pain-relief", "alkem", "Topical pain relief spray (small)."),
        ("PAIN005", "DOLNIC Gel (R.T Pharma)", "30 g", 105.05, 55.0, "pain-relief", "other", "Pain relieving gel."),
        ("PAIN006", "OMNI HOT Gel (Cipla)", "15 g", 43.56, 29.0, "pain-relief", "cipla", "Warm analgesic gel."),
        ("PAIN007", "NIMULID Strong Gel", "30 g", 133.0, 110.0, "pain-relief", "other", "Topical nimesulide pain gel."),

        # Glucose & ORS
        ("ORS001", "PROLYTE ORS Liquid", "200 ml", 29.4, 13.0, "glucose-ors", "other", "Ready-to-drink ORS liquid."),
        ("ORS002", "ORS Powder (Glenmark)", "30×21.8 g", 25.29, 195.0, "glucose-ors", "glenmark", "ORS powder sachet pack."),
        ("ORS003", "MEDWIN ORS", "1×25", 130.0, 100.0, "glucose-ors", "other", "ORS powder pack of 25."),
        ("ORS004", "GLUCOSE-D (Gandhi)", "100 g", 40.0, 14.0, "glucose-ors", "other", "Glucose-D energy powder."),
        ("ORS005", "ENERGIC Powder (Gandhi)", "55 g", 55.0, 16.0, "glucose-ors", "other", "Energy powder."),
        ("ORS006", "DIV Cool Energy", "105 g", 60.0, 14.0, "glucose-ors", "other", "Flavoured energy drink powder."),

        # Candy & Lozenges
        ("CANDY001", "COFSILS Candy", "210 g", 210.0, 135.0, "candy-lozenges", "other", "Cough soothing candy."),
        ("CANDY002", "LARLA Candy Imli Mix (Wings)", "250 g", 250.0, 180.0, "candy-lozenges", "other", "Imli flavoured candy."),
        ("CANDY003", "LARLA Candy Jeera (Wings)", "250 g", 250.0, 180.0, "candy-lozenges", "other", "Jeera flavoured candy."),
        ("CANDY004", "VICKS Candy Cough Drop", "210 g", 210.0, 175.0, "candy-lozenges", "other", "Cough relief lozenges."),

        # Condoms & Special Products
        ("COND001", "FIRE 100 Tablets (PHSI)", "10×1×4", 177.0, 560.0, "condoms-sildenafil", "phsi", "Sildenafil 100 mg tablet."),
        ("COND002", "ZYGORA FORCE Tablets (GPP)", "20×1×4", 175.0, 21.0, "condoms-sildenafil", "gpp", "Erectile dysfunction tablet."),
        ("COND003", "MANFORCE 100 Tablet (Mankind)", "1×4", 255.0, 145.0, "condoms-sildenafil", "mankind", "Sildenafil 100 mg tablet."),
        ("COND004", "MANFORCE 50 Tablet (Mankind)", "1 pack", 297.0, 165.0, "condoms-sildenafil", "mankind", "Sildenafil 50 mg tablet."),
        ("COND005", "MOODS Dotted (10)", "1×10", 100.0, 50.0, "condoms-sildenafil", "other", "Dotted condoms pack of 10."),
        ("COND006", "KAMASUTRA Dotted (Flavoured)", "1×3", 30.0, 14.0, "condoms-sildenafil", "other", "Flavoured dotted condoms."),
        ("COND007", "MANFORCE Extra Dotted", "1×3", 20.0, 12.75, "condoms-sildenafil", "mankind", "Extra dotted condoms.")
    ]

    cursor.executemany('''
        INSERT OR IGNORE INTO products (id, name, pack, mrp, price, category, brand, description, in_stock)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
    ''', products)
    conn.commit()

# Order helpers

def generate_order_id():
    now = datetime.datetime.now()
    rand_num = random.randint(1000, 9999)
    return f"MKP-{now.strftime('%Y%m%d')}-{rand_num}"

def generate_invoice_number():
    now = datetime.datetime.now()
    rand_num = random.randint(1000, 9999)
    return f"MKP/INV/{now.strftime('%y%m')}/{rand_num}"

def save_new_order(data):
    conn = get_db_connection()
    cursor = conn.cursor()

    order_id = generate_order_id()
    user_id = data.get('user_id')
    shop_name = data.get('shop_name', '').strip()
    phone = data.get('phone', '').strip()
    email = data.get('email', '').strip()
    address = data.get('address', '').strip()
    items = data.get('items', [])

    subtotal = 0.0
    for it in items:
        price = float(it.get('price', 0))
        qty = int(it.get('qty', 1))
        subtotal += price * qty

    gst_amount = round(subtotal * 0.12, 2)
    grand_total = round(subtotal + gst_amount, 2)

    cursor.execute('''
        INSERT INTO orders (id, user_id, shop_name, phone, email, address, subtotal, gst_amount, grand_total, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Placed', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    ''', (order_id, user_id, shop_name, phone, email, address, subtotal, gst_amount, grand_total))

    for it in items:
        price = float(it.get('price', 0))
        qty = int(it.get('qty', 1))
        line_total = round(price * qty, 2)
        cursor.execute('''
            INSERT INTO order_items (order_id, product_id, product_name, price, qty, line_total)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (order_id, it.get('id', ''), it.get('name', ''), price, qty, line_total))

    conn.commit()
    conn.close()

    return order_id

def get_order_by_id_or_invoice(identifier):
    conn = get_db_connection()
    cursor = conn.cursor()

    identifier = identifier.strip()
    cursor.execute('''
        SELECT * FROM orders WHERE id = ? OR invoice_no = ?
    ''', (identifier, identifier))
    order_row = cursor.fetchone()

    if not order_row:
        conn.close()
        return None

    order = dict(order_row)

    cursor.execute('''
        SELECT * FROM order_items WHERE order_id = ?
    ''', (order['id'],))
    items = [dict(row) for row in cursor.fetchall()]
    order['items'] = items

    conn.close()
    return order

def update_order_status_db(order_id, new_status, notes=""):
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute('SELECT * FROM orders WHERE id = ?', (order_id,))
    order = cursor.fetchone()
    if not order:
        conn.close()
        return False, "Order not found"

    invoice_no = order['invoice_no']
    invoice_date = order['invoice_date']

    if new_status in ['Packed', 'Dispatched', 'Delivered'] and not invoice_no:
        invoice_no = generate_invoice_number()
        invoice_date = datetime.datetime.now().strftime("%d-%m-%Y %I:%M %p")

    cursor.execute('''
        UPDATE orders
        SET status = ?,
            invoice_no = ?,
            invoice_date = ?,
            tracking_notes = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
    ''', (new_status, invoice_no, invoice_date, notes, order_id))

    conn.commit()
    conn.close()
    return True, invoice_no

if __name__ == '__main__':
    init_db()
    print("Database initialized successfully!")
