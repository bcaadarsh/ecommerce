import { Platform } from 'react-native';

export const API = 'http://127.0.0.1:5000';

const REQUEST_TIMEOUT_MS = 15000;

export async function apiRequest(path, method = 'GET', data) {
  if (!__DEV__ || Platform.OS !== 'android') {
    throw new Error('Android local development only.');
  }

  const controller = new AbortController();

  const timer = setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT_MS
  );

  const headers = {
    Origin: API,
    Accept: 'application/json',
  };

  const options = {
    method,
    credentials: 'include',
    headers,
    signal: controller.signal,
  };

  try {
    if (data instanceof FormData) {
      options.body = data;
    } else if (data !== undefined) {
      headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(data);
    }

    const response = await fetch(API + path, options);
    const text = await response.text();

    let result;

    try {
      result = JSON.parse(text);
    } catch {
      result = null;
    }

    if (response.status === 401) {
      throw Object.assign(
        new Error(
          result?.message ||
          'Authentication required. Please log in again.'
        ),
        { status: 401 }
      );
    }

    if (response.status === 403) {
      throw new Error('Access denied by the server.');
    }

    if (response.status === 413) {
      throw new Error('Uploaded file is too large.');
    }

    if (response.status >= 500) {
      throw new Error('Backend error. Please try again later.');
    }

    if (!response.ok) {
      throw new Error(
        result?.message ||
        'Request failed: ' + response.status
      );
    }

    if (!result || typeof result !== 'object' ||
        Array.isArray(result)) {
      throw new Error('Invalid response from backend.');
    }

    return result;

  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error(
        'Request timed out. Refresh before retrying a save.'
      );
    }

    if (error instanceof TypeError) {
      throw new Error(
        'Cannot connect to backend. Check server connection.'
      );
    }

    throw error;

  } finally {
    clearTimeout(timer);
  }
}



export async function apiPhoto(id, customer = false) {
  if (!__DEV__ || Platform.OS !== 'android') {
    throw new Error('Android local development only.');
  }

  const controller = new AbortController();

  const timer = setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT_MS
  );

  try {
    const response = await fetch(
      API + (
        customer
          ? `/api/demo/customer/photo?id=${id}`
          : `/api/demo/product/photo?id=${id}`
      ),
      {
        credentials: customer ? 'omit' : 'include',
        signal: controller.signal,
      }
    );

    if (response.status === 401) {
      throw Object.assign(
        new Error('Session expired. Please log in again.'),
        { status: 401 }
      );
    }

    if (!response.ok) {
      throw new Error('Photo download failed.');
    }

    return await response.blob();

  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error('Photo download timed out.');
    }

    throw error;

  } finally {
    clearTimeout(timer);
  }
}
