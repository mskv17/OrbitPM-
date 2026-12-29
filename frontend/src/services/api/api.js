import axios from "axios";

const API_BASE_URL =
	import.meta.env.VITE_API_URL || "http://localhost:1800/api";
const BACKEND_ROOT_URL =
	import.meta.env.VITE_BACKEND_URL || API_BASE_URL.replace(/\/api\/?$/, "");

const SHIELD_SESSION_KEY = "orbitpm_shield_session";
// Proactive refresh before protector-shield's default 30-minute rotation window.
const SHIELD_SESSION_TTL_MS = 25 * 60 * 1000;

// Shared HTTP client for frontend requests to the OrbitPM API.
export const api = axios.create({
	baseURL: API_BASE_URL,
	headers: {
		"Content-Type": "application/json",
	},
	withCredentials: true,
});

// Dedicated client without request-signing interceptors for shield handshakes.
const shieldClient = axios.create({
	baseURL: BACKEND_ROOT_URL,
	withCredentials: true,
});

let shieldSession = loadStoredShieldSession();
let shieldSessionPromise = null;
let refreshRequest = null;

function loadStoredShieldSession() {
	try {
		const raw = sessionStorage.getItem(SHIELD_SESSION_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw);
		if (parsed?.sessionId && parsed?.token && parsed?.createdAt) {
			return parsed;
		}
		return null;
	} catch {
		return null;
	}
}

function saveShieldSession(session) {
	shieldSession = session;
	try {
		sessionStorage.setItem(SHIELD_SESSION_KEY, JSON.stringify(session));
	} catch {
		// Ignore storage restrictions (e.g. private browsing modes).
	}
}

function clearShieldSession() {
	shieldSession = null;
	try {
		sessionStorage.removeItem(SHIELD_SESSION_KEY);
	} catch {
		// Ignore storage restrictions.
	}
}

function isShieldSessionFresh(session) {
	if (!session?.sessionId || !session?.token || !session?.createdAt) {
		return false;
	}
	return Date.now() - session.createdAt < SHIELD_SESSION_TTL_MS;
}

// Initializes or rotates the protector-shield browser session once across concurrent calls.
export function ensureShieldSession(forceRefresh = false) {
	if (!forceRefresh && isShieldSessionFresh(shieldSession)) {
		return Promise.resolve(shieldSession);
	}

	if (!shieldSessionPromise) {
		const previous = shieldSession;
		const requestPromise =
			!forceRefresh && previous?.sessionId && previous?.token
				? shieldClient.post("/rotate-session", {
						sessionId: previous.sessionId,
						token: previous.token,
					})
				: shieldClient.get("/init-session");

		shieldSessionPromise = requestPromise
			.then((res) => {
				const payload = res.data?.data || res.data || {};
				const { sessionId, token } = payload;
				if (!sessionId || !token) {
					throw new Error("Invalid protector-shield session response");
				}
				const nextSession = {
					sessionId,
					token,
					createdAt: Date.now(),
				};
				saveShieldSession(nextSession);
				return nextSession;
			})
			.catch((err) => {
				clearShieldSession();
				throw err;
			})
			.finally(() => {
				shieldSessionPromise = null;
			});
	}

	return shieldSessionPromise;
}

// Pure-JS SHA-256 + HMAC-SHA256 fallback for insecure HTTP contexts where crypto.subtle is unavailable.
const SHA256_K = new Uint32Array([
	0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
	0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
	0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
	0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
	0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
	0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
	0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
	0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
	0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
	0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
	0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256Bytes(data) {
	const bitLen = data.length * 8;
	const paddedLen = Math.ceil((data.length + 9) / 64) * 64;
	const padded = new Uint8Array(paddedLen);
	padded.set(data);
	padded[data.length] = 0x80;
	const view = new DataView(padded.buffer);
	view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
	view.setUint32(paddedLen - 4, bitLen >>> 0, false);

	const h = new Uint32Array([
		0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c,
		0x1f83d9ab, 0x5be0cd19,
	]);
	const w = new Uint32Array(64);
	const rotr = (n, x) => (x >>> n) | (x << (32 - n));

	for (let offset = 0; offset < paddedLen; offset += 64) {
		for (let i = 0; i < 16; i++) {
			w[i] = view.getUint32(offset + i * 4, false);
		}
		for (let i = 16; i < 64; i++) {
			const s0 = rotr(7, w[i - 15]) ^ rotr(18, w[i - 15]) ^ (w[i - 15] >>> 3);
			const s1 = rotr(17, w[i - 2]) ^ rotr(19, w[i - 2]) ^ (w[i - 2] >>> 10);
			w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
		}
		let [a, b, c, d, e, f, g, hh] = h;
		for (let i = 0; i < 64; i++) {
			const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
			const ch = (e & f) ^ (~e & g);
			const temp1 = (hh + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
			const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
			const maj = (a & b) ^ (a & c) ^ (b & c);
			const temp2 = (S0 + maj) >>> 0;
			hh = g;
			g = f;
			f = e;
			e = (d + temp1) >>> 0;
			d = c;
			c = b;
			b = a;
			a = (temp1 + temp2) >>> 0;
		}
		h[0] = (h[0] + a) >>> 0;
		h[1] = (h[1] + b) >>> 0;
		h[2] = (h[2] + c) >>> 0;
		h[3] = (h[3] + d) >>> 0;
		h[4] = (h[4] + e) >>> 0;
		h[5] = (h[5] + f) >>> 0;
		h[6] = (h[6] + g) >>> 0;
		h[7] = (h[7] + hh) >>> 0;
	}

	const out = new Uint8Array(32);
	const outView = new DataView(out.buffer);
	for (let i = 0; i < 8; i++) {
		outView.setUint32(i * 4, h[i], false);
	}
	return out;
}

function hmacSha256HexFallback(keyBytes, messageBytes) {
	const blockSize = 64;
	let key = keyBytes.length > blockSize ? sha256Bytes(keyBytes) : keyBytes;
	const paddedKey = new Uint8Array(blockSize);
	paddedKey.set(key);

	const oKeyPad = new Uint8Array(blockSize);
	const iKeyPad = new Uint8Array(blockSize);
	for (let i = 0; i < blockSize; i++) {
		oKeyPad[i] = paddedKey[i] ^ 0x5c;
		iKeyPad[i] = paddedKey[i] ^ 0x36;
	}

	const innerInput = new Uint8Array(blockSize + messageBytes.length);
	innerInput.set(iKeyPad);
	innerInput.set(messageBytes, blockSize);
	const innerHash = sha256Bytes(innerInput);

	const outerInput = new Uint8Array(blockSize + innerHash.length);
	outerInput.set(oKeyPad);
	outerInput.set(innerHash, blockSize);
	const finalBytes = sha256Bytes(outerInput);

	return Array.from(finalBytes)
		.map((b) => b.toString(16).padStart(2, "0"))
		.join("");
}

async function signRequest(sessionToken, message) {
	const encoder = new TextEncoder();
	const keyBytes = encoder.encode(sessionToken);
	const msgBytes = encoder.encode(message);

	if (globalThis.crypto?.subtle) {
		const cryptoKey = await globalThis.crypto.subtle.importKey(
			"raw",
			keyBytes,
			{ name: "HMAC", hash: "SHA-256" },
			false,
			["sign"],
		);
		const sigBuffer = await globalThis.crypto.subtle.sign(
			"HMAC",
			cryptoKey,
			msgBytes,
		);
		return Array.from(new Uint8Array(sigBuffer))
			.map((b) => b.toString(16).padStart(2, "0"))
			.join("");
	}

	return hmacSha256HexFallback(keyBytes, msgBytes);
}

function getRequestPath(config) {
	const fullUri = api.getUri(config);
	const origin =
		typeof window !== "undefined" && window.location?.origin
			? window.location.origin
			: "http://localhost";
	const parsed = new URL(fullUri, origin);
	return `${parsed.pathname}${parsed.search}`;
}

// Signs every outgoing request with protector-shield session & HMAC headers.
api.interceptors.request.use(
	async (config) => {
		const { sessionId, token } = await ensureShieldSession();
		const timestamp = String(Math.floor(Date.now() / 1000));
		const requestPath = getRequestPath(config);
		const signature = await signRequest(token, `${requestPath}${timestamp}`);

		if (config.headers && typeof config.headers.set === "function") {
			config.headers.set("x-session-id", sessionId);
			config.headers.set("x-session-token", token);
			config.headers.set("x-timestamp", timestamp);
			config.headers.set("x-signature", signature);
		} else {
			config.headers = {
				...(config.headers || {}),
				"x-session-id": sessionId,
				"x-session-token": token,
				"x-timestamp": timestamp,
				"x-signature": signature,
			};
		}

		return config;
	},
	(error) => Promise.reject(error),
);

// Refreshes the session once when several requests fail at the same time.
function refreshSession() {
	if (!refreshRequest) {
		refreshRequest = api
			.request({
				method: "POST",
				url: "/auth/refresh-token",
				skipAuthRefresh: true,
			})
			.finally(() => {
				refreshRequest = null;
			});
	}

	return refreshRequest;
}

function redirectToAuth() {
	localStorage.removeItem("user");
	window.location.assign("/auth");
}

// Handles protector-shield 403 resets and retries an expired 401 request once.
api.interceptors.response.use(
	(response) => response,
	async (error) => {
		const originalRequest = error.config;
		const status = error.response?.status;
		const isShieldForbidden =
			status === 403 &&
			typeof error.response?.data === "string" &&
			error.response.data.trim() === "Forbidden";

		if (
			isShieldForbidden &&
			originalRequest &&
			!originalRequest._shieldRetry
		) {
			originalRequest._shieldRetry = true;
			clearShieldSession();
			await ensureShieldSession(true);
			return api.request(originalRequest);
		}

		const isUnauthorized = status === 401;
		const isRefreshRequest = originalRequest?.skipAuthRefresh;

		if (isRefreshRequest) {
			redirectToAuth();
			return Promise.reject(error);
		}

		if (!isUnauthorized || !originalRequest || originalRequest._retry) {
			return Promise.reject(error);
		}

		originalRequest._retry = true;

		try {
			await refreshSession();
			return api.request(originalRequest);
		} catch (refreshError) {
			redirectToAuth();
			return Promise.reject(refreshError);
		}
	},
);

// Converts Axios and network failures into one predictable error shape.
export function handleApiError(error) {
	if (error?.isApiError) return error;

	const message =
		error.response?.data?.message ||
		error.data?.message ||
		error.message ||
		"Something went wrong";

	const apiError = new Error(message);
	apiError.status = error.response?.status || error.status || 0;
	apiError.data = error.response?.data || error.data || null;
	apiError.isApiError = true;

	return apiError;
}

// Sends a request and applies the shared error handling to every API call.
export async function request(method, url, options = {}) {
	try {
		const response = await api.request({
			...options,
			method,
			url,
		});

		return response.data;
	} catch (error) {
		throw handleApiError(error);
	}
}

// Common HTTP method helpers for feature-specific API services.
export const get = (url, config = {}) => request("GET", url, config);
export const post = (url, data = {}, config = {}) =>
	request("POST", url, { ...config, data });
export const put = (url, data = {}, config = {}) =>
	request("PUT", url, { ...config, data });
export const patch = (url, data = {}, config = {}) =>
	request("PATCH", url, { ...config, data });
export const del = (url, config = {}) => request("DELETE", url, config);
