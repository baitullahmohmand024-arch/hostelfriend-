// node_modules/workbox-core/_version.js
try {
	self["workbox:core:7.4.0"] && _();
} catch (e) {}
// node_modules/workbox-core/models/messages/messageGenerator.js
var fallback = (code, ...args) => {
	let msg = code;
	if (args.length > 0) msg += ` :: ${JSON.stringify(args)}`;
	return msg;
};
var messageGenerator = fallback;
// node_modules/workbox-core/_private/WorkboxError.js
/**
* Workbox errors should be thrown with this class.
* This allows use to ensure the type easily in tests,
* helps developers identify errors from workbox
* easily and allows use to optimise error
* messages correctly.
*
* @private
*/
var WorkboxError = class extends Error {
	/**
	*
	* @param {string} errorCode The error code that
	* identifies this particular error.
	* @param {Object=} details Any relevant arguments
	* that will help developers identify issues should
	* be added as a key on the context object.
	*/
	constructor(errorCode, details) {
		const message = messageGenerator(errorCode, details);
		super(message);
		this.name = errorCode;
		this.details = details;
	}
};
// node_modules/workbox-core/models/quotaErrorCallbacks.js
var quotaErrorCallbacks = /* @__PURE__ */ new Set();
// node_modules/workbox-core/registerQuotaErrorCallback.js
/**
* Adds a function to the set of quotaErrorCallbacks that will be executed if
* there's a quota error.
*
* @param {Function} callback
* @memberof workbox-core
*/
function registerQuotaErrorCallback(callback) {
	quotaErrorCallbacks.add(callback);
}
// node_modules/workbox-core/_private/cacheNames.js
var _cacheNameDetails = {
	googleAnalytics: "googleAnalytics",
	precache: "precache-v2",
	prefix: "workbox",
	runtime: "runtime",
	suffix: typeof registration !== "undefined" ? registration.scope : ""
};
var _createCacheName = (cacheName) => {
	return [
		_cacheNameDetails.prefix,
		cacheName,
		_cacheNameDetails.suffix
	].filter((value) => value && value.length > 0).join("-");
};
var eachCacheNameDetail = (fn) => {
	for (const key of Object.keys(_cacheNameDetails)) fn(key);
};
var cacheNames = {
	updateDetails: (details) => {
		eachCacheNameDetail((key) => {
			if (typeof details[key] === "string") _cacheNameDetails[key] = details[key];
		});
	},
	getGoogleAnalyticsName: (userCacheName) => {
		return userCacheName || _createCacheName(_cacheNameDetails.googleAnalytics);
	},
	getPrecacheName: (userCacheName) => {
		return userCacheName || _createCacheName(_cacheNameDetails.precache);
	},
	getPrefix: () => {
		return _cacheNameDetails.prefix;
	},
	getRuntimeName: (userCacheName) => {
		return userCacheName || _createCacheName(_cacheNameDetails.runtime);
	},
	getSuffix: () => {
		return _cacheNameDetails.suffix;
	}
};
// node_modules/workbox-core/_private/cacheMatchIgnoreParams.js
function stripParams(fullURL, ignoreParams) {
	const strippedURL = new URL(fullURL);
	for (const param of ignoreParams) strippedURL.searchParams.delete(param);
	return strippedURL.href;
}
/**
* Matches an item in the cache, ignoring specific URL params. This is similar
* to the `ignoreSearch` option, but it allows you to ignore just specific
* params (while continuing to match on the others).
*
* @private
* @param {Cache} cache
* @param {Request} request
* @param {Object} matchOptions
* @param {Array<string>} ignoreParams
* @return {Promise<Response|undefined>}
*/
async function cacheMatchIgnoreParams(cache, request, ignoreParams, matchOptions) {
	const strippedRequestURL = stripParams(request.url, ignoreParams);
	if (request.url === strippedRequestURL) return cache.match(request, matchOptions);
	const keysOptions = Object.assign(Object.assign({}, matchOptions), { ignoreSearch: true });
	const cacheKeys = await cache.keys(request, keysOptions);
	for (const cacheKey of cacheKeys) if (strippedRequestURL === stripParams(cacheKey.url, ignoreParams)) return cache.match(cacheKey, matchOptions);
}
// node_modules/workbox-core/_private/canConstructResponseFromBodyStream.js
var supportStatus;
/**
* A utility function that determines whether the current browser supports
* constructing a new `Response` from a `response.body` stream.
*
* @return {boolean} `true`, if the current browser can successfully
*     construct a `Response` from a `response.body` stream, `false` otherwise.
*
* @private
*/
function canConstructResponseFromBodyStream() {
	if (supportStatus === void 0) {
		const testResponse = new Response("");
		if ("body" in testResponse) try {
			new Response(testResponse.body);
			supportStatus = true;
		} catch (error) {
			supportStatus = false;
		}
		supportStatus = false;
	}
	return supportStatus;
}
// node_modules/workbox-core/_private/dontWaitFor.js
/**
* A helper function that prevents a promise from being flagged as unused.
*
* @private
**/
function dontWaitFor(promise) {
	promise.then(() => {});
}
// node_modules/workbox-core/_private/Deferred.js
/**
* The Deferred class composes Promises in a way that allows for them to be
* resolved or rejected from outside the constructor. In most cases promises
* should be used directly, but Deferreds can be necessary when the logic to
* resolve a promise must be separate.
*
* @private
*/
var Deferred$1 = class {
	/**
	* Creates a promise and exposes its resolve and reject functions as methods.
	*/
	constructor() {
		this.promise = new Promise((resolve, reject) => {
			this.resolve = resolve;
			this.reject = reject;
		});
	}
};
// node_modules/workbox-core/_private/executeQuotaErrorCallbacks.js
/**
* Runs all of the callback functions, one at a time sequentially, in the order
* in which they were registered.
*
* @memberof workbox-core
* @private
*/
async function executeQuotaErrorCallbacks() {
	for (const callback of quotaErrorCallbacks) await callback();
}
// node_modules/workbox-core/_private/getFriendlyURL.js
var getFriendlyURL = (url) => {
	return new URL(String(url), location.href).href.replace(new RegExp(`^${location.origin}`), "");
};
// node_modules/workbox-core/_private/timeout.js
/**
* Returns a promise that resolves and the passed number of milliseconds.
* This utility is an async/await-friendly version of `setTimeout`.
*
* @param {number} ms
* @return {Promise}
* @private
*/
function timeout(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
// node_modules/workbox-core/_private/waitUntil.js
/**
* A utility method that makes it easier to use `event.waitUntil` with
* async functions and return the result.
*
* @param {ExtendableEvent} event
* @param {Function} asyncFn
* @return {Function}
* @private
*/
function waitUntil(event, asyncFn) {
	const returnPromise = asyncFn();
	event.waitUntil(returnPromise);
	return returnPromise;
}
// node_modules/workbox-core/copyResponse.js
/**
* Allows developers to copy a response and modify its `headers`, `status`,
* or `statusText` values (the values settable via a
* [`ResponseInit`]{@link https://developer.mozilla.org/en-US/docs/Web/API/Response/Response#Syntax}
* object in the constructor).
* To modify these values, pass a function as the second argument. That
* function will be invoked with a single object with the response properties
* `{headers, status, statusText}`. The return value of this function will
* be used as the `ResponseInit` for the new `Response`. To change the values
* either modify the passed parameter(s) and return it, or return a totally
* new object.
*
* This method is intentionally limited to same-origin responses, regardless of
* whether CORS was used or not.
*
* @param {Response} response
* @param {Function} modifier
* @memberof workbox-core
*/
async function copyResponse(response, modifier) {
	let origin = null;
	if (response.url) origin = new URL(response.url).origin;
	if (origin !== self.location.origin) throw new WorkboxError("cross-origin-copy-response", { origin });
	const clonedResponse = response.clone();
	const responseInit = {
		headers: new Headers(clonedResponse.headers),
		status: clonedResponse.status,
		statusText: clonedResponse.statusText
	};
	const modifiedResponseInit = modifier ? modifier(responseInit) : responseInit;
	const body = canConstructResponseFromBodyStream() ? clonedResponse.body : await clonedResponse.blob();
	return new Response(body, modifiedResponseInit);
}
// node_modules/workbox-core/clientsClaim.js
/**
* Claim any currently available clients once the service worker
* becomes active. This is normally used in conjunction with `skipWaiting()`.
*
* @memberof workbox-core
*/
function clientsClaim() {
	self.addEventListener("activate", () => self.clients.claim());
}
// node_modules/workbox-cacheable-response/_version.js
try {
	self["workbox:cacheable-response:7.4.0"] && _();
} catch (e) {}
// node_modules/workbox-cacheable-response/CacheableResponse.js
/**
* This class allows you to set up rules determining what
* status codes and/or headers need to be present in order for a
* [`Response`](https://developer.mozilla.org/en-US/docs/Web/API/Response)
* to be considered cacheable.
*
* @memberof workbox-cacheable-response
*/
var CacheableResponse = class {
	/**
	* To construct a new CacheableResponse instance you must provide at least
	* one of the `config` properties.
	*
	* If both `statuses` and `headers` are specified, then both conditions must
	* be met for the `Response` to be considered cacheable.
	*
	* @param {Object} config
	* @param {Array<number>} [config.statuses] One or more status codes that a
	* `Response` can have and be considered cacheable.
	* @param {Object<string,string>} [config.headers] A mapping of header names
	* and expected values that a `Response` can have and be considered cacheable.
	* If multiple headers are provided, only one needs to be present.
	*/
	constructor(config = {}) {
		this._statuses = config.statuses;
		this._headers = config.headers;
	}
	/**
	* Checks a response to see whether it's cacheable or not, based on this
	* object's configuration.
	*
	* @param {Response} response The response whose cacheability is being
	* checked.
	* @return {boolean} `true` if the `Response` is cacheable, and `false`
	* otherwise.
	*/
	isResponseCacheable(response) {
		let cacheable = true;
		if (this._statuses) cacheable = this._statuses.includes(response.status);
		if (this._headers && cacheable) cacheable = Object.keys(this._headers).some((headerName) => {
			return response.headers.get(headerName) === this._headers[headerName];
		});
		return cacheable;
	}
};
// node_modules/workbox-cacheable-response/CacheableResponsePlugin.js
/**
* A class implementing the `cacheWillUpdate` lifecycle callback. This makes it
* easier to add in cacheability checks to requests made via Workbox's built-in
* strategies.
*
* @memberof workbox-cacheable-response
*/
var CacheableResponsePlugin = class {
	/**
	* To construct a new CacheableResponsePlugin instance you must provide at
	* least one of the `config` properties.
	*
	* If both `statuses` and `headers` are specified, then both conditions must
	* be met for the `Response` to be considered cacheable.
	*
	* @param {Object} config
	* @param {Array<number>} [config.statuses] One or more status codes that a
	* `Response` can have and be considered cacheable.
	* @param {Object<string,string>} [config.headers] A mapping of header names
	* and expected values that a `Response` can have and be considered cacheable.
	* If multiple headers are provided, only one needs to be present.
	*/
	constructor(config) {
		/**
		* @param {Object} options
		* @param {Response} options.response
		* @return {Response|null}
		* @private
		*/
		this.cacheWillUpdate = async ({ response }) => {
			if (this._cacheableResponse.isResponseCacheable(response)) return response;
			return null;
		};
		this._cacheableResponse = new CacheableResponse(config);
	}
};
// node_modules/idb/build/wrap-idb-value.js
var instanceOfAny = (object, constructors) => constructors.some((c) => object instanceof c);
var idbProxyableTypes;
var cursorAdvanceMethods;
function getIdbProxyableTypes() {
	return idbProxyableTypes || (idbProxyableTypes = [
		IDBDatabase,
		IDBObjectStore,
		IDBIndex,
		IDBCursor,
		IDBTransaction
	]);
}
function getCursorAdvanceMethods() {
	return cursorAdvanceMethods || (cursorAdvanceMethods = [
		IDBCursor.prototype.advance,
		IDBCursor.prototype.continue,
		IDBCursor.prototype.continuePrimaryKey
	]);
}
var cursorRequestMap = /* @__PURE__ */ new WeakMap();
var transactionDoneMap = /* @__PURE__ */ new WeakMap();
var transactionStoreNamesMap = /* @__PURE__ */ new WeakMap();
var transformCache = /* @__PURE__ */ new WeakMap();
var reverseTransformCache = /* @__PURE__ */ new WeakMap();
function promisifyRequest(request) {
	const promise = new Promise((resolve, reject) => {
		const unlisten = () => {
			request.removeEventListener("success", success);
			request.removeEventListener("error", error);
		};
		const success = () => {
			resolve(wrap(request.result));
			unlisten();
		};
		const error = () => {
			reject(request.error);
			unlisten();
		};
		request.addEventListener("success", success);
		request.addEventListener("error", error);
	});
	promise.then((value) => {
		if (value instanceof IDBCursor) cursorRequestMap.set(value, request);
	}).catch(() => {});
	reverseTransformCache.set(promise, request);
	return promise;
}
function cacheDonePromiseForTransaction(tx) {
	if (transactionDoneMap.has(tx)) return;
	const done = new Promise((resolve, reject) => {
		const unlisten = () => {
			tx.removeEventListener("complete", complete);
			tx.removeEventListener("error", error);
			tx.removeEventListener("abort", error);
		};
		const complete = () => {
			resolve();
			unlisten();
		};
		const error = () => {
			reject(tx.error || new DOMException("AbortError", "AbortError"));
			unlisten();
		};
		tx.addEventListener("complete", complete);
		tx.addEventListener("error", error);
		tx.addEventListener("abort", error);
	});
	transactionDoneMap.set(tx, done);
}
var idbProxyTraps = {
	get(target, prop, receiver) {
		if (target instanceof IDBTransaction) {
			if (prop === "done") return transactionDoneMap.get(target);
			if (prop === "objectStoreNames") return target.objectStoreNames || transactionStoreNamesMap.get(target);
			if (prop === "store") return receiver.objectStoreNames[1] ? void 0 : receiver.objectStore(receiver.objectStoreNames[0]);
		}
		return wrap(target[prop]);
	},
	set(target, prop, value) {
		target[prop] = value;
		return true;
	},
	has(target, prop) {
		if (target instanceof IDBTransaction && (prop === "done" || prop === "store")) return true;
		return prop in target;
	}
};
function replaceTraps(callback) {
	idbProxyTraps = callback(idbProxyTraps);
}
function wrapFunction(func) {
	if (func === IDBDatabase.prototype.transaction && !("objectStoreNames" in IDBTransaction.prototype)) return function(storeNames, ...args) {
		const tx = func.call(unwrap(this), storeNames, ...args);
		transactionStoreNamesMap.set(tx, storeNames.sort ? storeNames.sort() : [storeNames]);
		return wrap(tx);
	};
	if (getCursorAdvanceMethods().includes(func)) return function(...args) {
		func.apply(unwrap(this), args);
		return wrap(cursorRequestMap.get(this));
	};
	return function(...args) {
		return wrap(func.apply(unwrap(this), args));
	};
}
function transformCachableValue(value) {
	if (typeof value === "function") return wrapFunction(value);
	if (value instanceof IDBTransaction) cacheDonePromiseForTransaction(value);
	if (instanceOfAny(value, getIdbProxyableTypes())) return new Proxy(value, idbProxyTraps);
	return value;
}
function wrap(value) {
	if (value instanceof IDBRequest) return promisifyRequest(value);
	if (transformCache.has(value)) return transformCache.get(value);
	const newValue = transformCachableValue(value);
	if (newValue !== value) {
		transformCache.set(value, newValue);
		reverseTransformCache.set(newValue, value);
	}
	return newValue;
}
var unwrap = (value) => reverseTransformCache.get(value);
// node_modules/idb/build/index.js
/**
* Open a database.
*
* @param name Name of the database.
* @param version Schema version.
* @param callbacks Additional callbacks.
*/
function openDB(name, version, { blocked, upgrade, blocking, terminated } = {}) {
	const request = indexedDB.open(name, version);
	const openPromise = wrap(request);
	if (upgrade) request.addEventListener("upgradeneeded", (event) => {
		upgrade(wrap(request.result), event.oldVersion, event.newVersion, wrap(request.transaction), event);
	});
	if (blocked) request.addEventListener("blocked", (event) => blocked(event.oldVersion, event.newVersion, event));
	openPromise.then((db) => {
		if (terminated) db.addEventListener("close", () => terminated());
		if (blocking) db.addEventListener("versionchange", (event) => blocking(event.oldVersion, event.newVersion, event));
	}).catch(() => {});
	return openPromise;
}
/**
* Delete a database.
*
* @param name Name of the database.
*/
function deleteDB(name, { blocked } = {}) {
	const request = indexedDB.deleteDatabase(name);
	if (blocked) request.addEventListener("blocked", (event) => blocked(event.oldVersion, event));
	return wrap(request).then(() => void 0);
}
var readMethods = [
	"get",
	"getKey",
	"getAll",
	"getAllKeys",
	"count"
];
var writeMethods = [
	"put",
	"add",
	"delete",
	"clear"
];
var cachedMethods = /* @__PURE__ */ new Map();
function getMethod(target, prop) {
	if (!(target instanceof IDBDatabase && !(prop in target) && typeof prop === "string")) return;
	if (cachedMethods.get(prop)) return cachedMethods.get(prop);
	const targetFuncName = prop.replace(/FromIndex$/, "");
	const useIndex = prop !== targetFuncName;
	const isWrite = writeMethods.includes(targetFuncName);
	if (!(targetFuncName in (useIndex ? IDBIndex : IDBObjectStore).prototype) || !(isWrite || readMethods.includes(targetFuncName))) return;
	const method = async function(storeName, ...args) {
		const tx = this.transaction(storeName, isWrite ? "readwrite" : "readonly");
		let target = tx.store;
		if (useIndex) target = target.index(args.shift());
		return (await Promise.all([target[targetFuncName](...args), isWrite && tx.done]))[0];
	};
	cachedMethods.set(prop, method);
	return method;
}
replaceTraps((oldTraps) => ({
	...oldTraps,
	get: (target, prop, receiver) => getMethod(target, prop) || oldTraps.get(target, prop, receiver),
	has: (target, prop) => !!getMethod(target, prop) || oldTraps.has(target, prop)
}));
// node_modules/workbox-expiration/_version.js
try {
	self["workbox:expiration:7.4.0"] && _();
} catch (e) {}
// node_modules/workbox-expiration/models/CacheTimestampsModel.js
var DB_NAME$1 = "workbox-expiration";
var CACHE_OBJECT_STORE = "cache-entries";
var normalizeURL = (unNormalizedUrl) => {
	const url = new URL(unNormalizedUrl, location.href);
	url.hash = "";
	return url.href;
};
/**
* Returns the timestamp model.
*
* @private
*/
var CacheTimestampsModel = class {
	/**
	*
	* @param {string} cacheName
	*
	* @private
	*/
	constructor(cacheName) {
		this._db = null;
		this._cacheName = cacheName;
	}
	/**
	* Performs an upgrade of indexedDB.
	*
	* @param {IDBPDatabase<CacheDbSchema>} db
	*
	* @private
	*/
	_upgradeDb(db) {
		const objStore = db.createObjectStore(CACHE_OBJECT_STORE, { keyPath: "id" });
		objStore.createIndex("cacheName", "cacheName", { unique: false });
		objStore.createIndex("timestamp", "timestamp", { unique: false });
	}
	/**
	* Performs an upgrade of indexedDB and deletes deprecated DBs.
	*
	* @param {IDBPDatabase<CacheDbSchema>} db
	*
	* @private
	*/
	_upgradeDbAndDeleteOldDbs(db) {
		this._upgradeDb(db);
		if (this._cacheName) deleteDB(this._cacheName);
	}
	/**
	* @param {string} url
	* @param {number} timestamp
	*
	* @private
	*/
	async setTimestamp(url, timestamp) {
		url = normalizeURL(url);
		const entry = {
			url,
			timestamp,
			cacheName: this._cacheName,
			id: this._getId(url)
		};
		const tx = (await this.getDb()).transaction(CACHE_OBJECT_STORE, "readwrite", { durability: "relaxed" });
		await tx.store.put(entry);
		await tx.done;
	}
	/**
	* Returns the timestamp stored for a given URL.
	*
	* @param {string} url
	* @return {number | undefined}
	*
	* @private
	*/
	async getTimestamp(url) {
		const entry = await (await this.getDb()).get(CACHE_OBJECT_STORE, this._getId(url));
		return entry === null || entry === void 0 ? void 0 : entry.timestamp;
	}
	/**
	* Iterates through all the entries in the object store (from newest to
	* oldest) and removes entries once either `maxCount` is reached or the
	* entry's timestamp is less than `minTimestamp`.
	*
	* @param {number} minTimestamp
	* @param {number} maxCount
	* @return {Array<string>}
	*
	* @private
	*/
	async expireEntries(minTimestamp, maxCount) {
		const db = await this.getDb();
		let cursor = await db.transaction(CACHE_OBJECT_STORE).store.index("timestamp").openCursor(null, "prev");
		const entriesToDelete = [];
		let entriesNotDeletedCount = 0;
		while (cursor) {
			const result = cursor.value;
			if (result.cacheName === this._cacheName) {
				if (minTimestamp && result.timestamp < minTimestamp || maxCount && entriesNotDeletedCount >= maxCount) entriesToDelete.push(cursor.value);
				else entriesNotDeletedCount++;
			}
			cursor = await cursor.continue();
		}
		const urlsDeleted = [];
		for (const entry of entriesToDelete) {
			await db.delete(CACHE_OBJECT_STORE, entry.id);
			urlsDeleted.push(entry.url);
		}
		return urlsDeleted;
	}
	/**
	* Takes a URL and returns an ID that will be unique in the object store.
	*
	* @param {string} url
	* @return {string}
	*
	* @private
	*/
	_getId(url) {
		return this._cacheName + "|" + normalizeURL(url);
	}
	/**
	* Returns an open connection to the database.
	*
	* @private
	*/
	async getDb() {
		if (!this._db) this._db = await openDB(DB_NAME$1, 1, { upgrade: this._upgradeDbAndDeleteOldDbs.bind(this) });
		return this._db;
	}
};
// node_modules/workbox-expiration/CacheExpiration.js
/**
* The `CacheExpiration` class allows you define an expiration and / or
* limit on the number of responses stored in a
* [`Cache`](https://developer.mozilla.org/en-US/docs/Web/API/Cache).
*
* @memberof workbox-expiration
*/
var CacheExpiration = class {
	/**
	* To construct a new CacheExpiration instance you must provide at least
	* one of the `config` properties.
	*
	* @param {string} cacheName Name of the cache to apply restrictions to.
	* @param {Object} config
	* @param {number} [config.maxEntries] The maximum number of entries to cache.
	* Entries used the least will be removed as the maximum is reached.
	* @param {number} [config.maxAgeSeconds] The maximum age of an entry before
	* it's treated as stale and removed.
	* @param {Object} [config.matchOptions] The [`CacheQueryOptions`](https://developer.mozilla.org/en-US/docs/Web/API/Cache/delete#Parameters)
	* that will be used when calling `delete()` on the cache.
	*/
	constructor(cacheName, config = {}) {
		this._isRunning = false;
		this._rerunRequested = false;
		this._maxEntries = config.maxEntries;
		this._maxAgeSeconds = config.maxAgeSeconds;
		this._matchOptions = config.matchOptions;
		this._cacheName = cacheName;
		this._timestampModel = new CacheTimestampsModel(cacheName);
	}
	/**
	* Expires entries for the given cache and given criteria.
	*/
	async expireEntries() {
		if (this._isRunning) {
			this._rerunRequested = true;
			return;
		}
		this._isRunning = true;
		const minTimestamp = this._maxAgeSeconds ? Date.now() - this._maxAgeSeconds * 1e3 : 0;
		const urlsExpired = await this._timestampModel.expireEntries(minTimestamp, this._maxEntries);
		const cache = await self.caches.open(this._cacheName);
		for (const url of urlsExpired) await cache.delete(url, this._matchOptions);
		this._isRunning = false;
		if (this._rerunRequested) {
			this._rerunRequested = false;
			dontWaitFor(this.expireEntries());
		}
	}
	/**
	* Update the timestamp for the given URL. This ensures the when
	* removing entries based on maximum entries, most recently used
	* is accurate or when expiring, the timestamp is up-to-date.
	*
	* @param {string} url
	*/
	async updateTimestamp(url) {
		await this._timestampModel.setTimestamp(url, Date.now());
	}
	/**
	* Can be used to check if a URL has expired or not before it's used.
	*
	* This requires a look up from IndexedDB, so can be slow.
	*
	* Note: This method will not remove the cached entry, call
	* `expireEntries()` to remove indexedDB and Cache entries.
	*
	* @param {string} url
	* @return {boolean}
	*/
	async isURLExpired(url) {
		if (!this._maxAgeSeconds) return false;
		else {
			const timestamp = await this._timestampModel.getTimestamp(url);
			const expireOlderThan = Date.now() - this._maxAgeSeconds * 1e3;
			return timestamp !== void 0 ? timestamp < expireOlderThan : true;
		}
	}
	/**
	* Removes the IndexedDB object store used to keep track of cache expiration
	* metadata.
	*/
	async delete() {
		this._rerunRequested = false;
		await this._timestampModel.expireEntries(Infinity);
	}
};
// node_modules/workbox-expiration/ExpirationPlugin.js
/**
* This plugin can be used in a `workbox-strategy` to regularly enforce a
* limit on the age and / or the number of cached requests.
*
* It can only be used with `workbox-strategy` instances that have a
* [custom `cacheName` property set](/web/tools/workbox/guides/configure-workbox#custom_cache_names_in_strategies).
* In other words, it can't be used to expire entries in strategy that uses the
* default runtime cache name.
*
* Whenever a cached response is used or updated, this plugin will look
* at the associated cache and remove any old or extra responses.
*
* When using `maxAgeSeconds`, responses may be used *once* after expiring
* because the expiration clean up will not have occurred until *after* the
* cached response has been used. If the response has a "Date" header, then
* a light weight expiration check is performed and the response will not be
* used immediately.
*
* When using `maxEntries`, the entry least-recently requested will be removed
* from the cache first.
*
* @memberof workbox-expiration
*/
var ExpirationPlugin = class {
	/**
	* @param {ExpirationPluginOptions} config
	* @param {number} [config.maxEntries] The maximum number of entries to cache.
	* Entries used the least will be removed as the maximum is reached.
	* @param {number} [config.maxAgeSeconds] The maximum age of an entry before
	* it's treated as stale and removed.
	* @param {Object} [config.matchOptions] The [`CacheQueryOptions`](https://developer.mozilla.org/en-US/docs/Web/API/Cache/delete#Parameters)
	* that will be used when calling `delete()` on the cache.
	* @param {boolean} [config.purgeOnQuotaError] Whether to opt this cache in to
	* automatic deletion if the available storage quota has been exceeded.
	*/
	constructor(config = {}) {
		/**
		* A "lifecycle" callback that will be triggered automatically by the
		* `workbox-strategies` handlers when a `Response` is about to be returned
		* from a [Cache](https://developer.mozilla.org/en-US/docs/Web/API/Cache) to
		* the handler. It allows the `Response` to be inspected for freshness and
		* prevents it from being used if the `Response`'s `Date` header value is
		* older than the configured `maxAgeSeconds`.
		*
		* @param {Object} options
		* @param {string} options.cacheName Name of the cache the response is in.
		* @param {Response} options.cachedResponse The `Response` object that's been
		*     read from a cache and whose freshness should be checked.
		* @return {Response} Either the `cachedResponse`, if it's
		*     fresh, or `null` if the `Response` is older than `maxAgeSeconds`.
		*
		* @private
		*/
		this.cachedResponseWillBeUsed = async ({ event, request, cacheName, cachedResponse }) => {
			if (!cachedResponse) return null;
			const isFresh = this._isResponseDateFresh(cachedResponse);
			const cacheExpiration = this._getCacheExpiration(cacheName);
			dontWaitFor(cacheExpiration.expireEntries());
			const updateTimestampDone = cacheExpiration.updateTimestamp(request.url);
			if (event) try {
				event.waitUntil(updateTimestampDone);
			} catch (error) {}
			return isFresh ? cachedResponse : null;
		};
		/**
		* A "lifecycle" callback that will be triggered automatically by the
		* `workbox-strategies` handlers when an entry is added to a cache.
		*
		* @param {Object} options
		* @param {string} options.cacheName Name of the cache that was updated.
		* @param {string} options.request The Request for the cached entry.
		*
		* @private
		*/
		this.cacheDidUpdate = async ({ cacheName, request }) => {
			const cacheExpiration = this._getCacheExpiration(cacheName);
			await cacheExpiration.updateTimestamp(request.url);
			await cacheExpiration.expireEntries();
		};
		this._config = config;
		this._maxAgeSeconds = config.maxAgeSeconds;
		this._cacheExpirations = /* @__PURE__ */ new Map();
		if (config.purgeOnQuotaError) registerQuotaErrorCallback(() => this.deleteCacheAndMetadata());
	}
	/**
	* A simple helper method to return a CacheExpiration instance for a given
	* cache name.
	*
	* @param {string} cacheName
	* @return {CacheExpiration}
	*
	* @private
	*/
	_getCacheExpiration(cacheName) {
		if (cacheName === cacheNames.getRuntimeName()) throw new WorkboxError("expire-custom-caches-only");
		let cacheExpiration = this._cacheExpirations.get(cacheName);
		if (!cacheExpiration) {
			cacheExpiration = new CacheExpiration(cacheName, this._config);
			this._cacheExpirations.set(cacheName, cacheExpiration);
		}
		return cacheExpiration;
	}
	/**
	* @param {Response} cachedResponse
	* @return {boolean}
	*
	* @private
	*/
	_isResponseDateFresh(cachedResponse) {
		if (!this._maxAgeSeconds) return true;
		const dateHeaderTimestamp = this._getDateHeaderTimestamp(cachedResponse);
		if (dateHeaderTimestamp === null) return true;
		return dateHeaderTimestamp >= Date.now() - this._maxAgeSeconds * 1e3;
	}
	/**
	* This method will extract the data header and parse it into a useful
	* value.
	*
	* @param {Response} cachedResponse
	* @return {number|null}
	*
	* @private
	*/
	_getDateHeaderTimestamp(cachedResponse) {
		if (!cachedResponse.headers.has("date")) return null;
		const dateHeader = cachedResponse.headers.get("date");
		const headerTime = new Date(dateHeader).getTime();
		if (isNaN(headerTime)) return null;
		return headerTime;
	}
	/**
	* This is a helper method that performs two operations:
	*
	* - Deletes *all* the underlying Cache instances associated with this plugin
	* instance, by calling caches.delete() on your behalf.
	* - Deletes the metadata from IndexedDB used to keep track of expiration
	* details for each Cache instance.
	*
	* When using cache expiration, calling this method is preferable to calling
	* `caches.delete()` directly, since this will ensure that the IndexedDB
	* metadata is also cleanly removed and open IndexedDB instances are deleted.
	*
	* Note that if you're *not* using cache expiration for a given cache, calling
	* `caches.delete()` and passing in the cache's name should be sufficient.
	* There is no Workbox-specific method needed for cleanup in that case.
	*/
	async deleteCacheAndMetadata() {
		for (const [cacheName, cacheExpiration] of this._cacheExpirations) {
			await self.caches.delete(cacheName);
			await cacheExpiration.delete();
		}
		this._cacheExpirations = /* @__PURE__ */ new Map();
	}
};
// node_modules/workbox-precaching/_version.js
try {
	self["workbox:precaching:7.4.0"] && _();
} catch (e) {}
// node_modules/workbox-precaching/utils/createCacheKey.js
var REVISION_SEARCH_PARAM = "__WB_REVISION__";
/**
* Converts a manifest entry into a versioned URL suitable for precaching.
*
* @param {Object|string} entry
* @return {string} A URL with versioning info.
*
* @private
* @memberof workbox-precaching
*/
function createCacheKey(entry) {
	if (!entry) throw new WorkboxError("add-to-cache-list-unexpected-type", { entry });
	if (typeof entry === "string") {
		const urlObject = new URL(entry, location.href);
		return {
			cacheKey: urlObject.href,
			url: urlObject.href
		};
	}
	const { revision, url } = entry;
	if (!url) throw new WorkboxError("add-to-cache-list-unexpected-type", { entry });
	if (!revision) {
		const urlObject = new URL(url, location.href);
		return {
			cacheKey: urlObject.href,
			url: urlObject.href
		};
	}
	const cacheKeyURL = new URL(url, location.href);
	const originalURL = new URL(url, location.href);
	cacheKeyURL.searchParams.set(REVISION_SEARCH_PARAM, revision);
	return {
		cacheKey: cacheKeyURL.href,
		url: originalURL.href
	};
}
// node_modules/workbox-precaching/utils/PrecacheInstallReportPlugin.js
/**
* A plugin, designed to be used with PrecacheController, to determine the
* of assets that were updated (or not updated) during the install event.
*
* @private
*/
var PrecacheInstallReportPlugin = class {
	constructor() {
		this.updatedURLs = [];
		this.notUpdatedURLs = [];
		this.handlerWillStart = async ({ request, state }) => {
			if (state) state.originalRequest = request;
		};
		this.cachedResponseWillBeUsed = async ({ event, state, cachedResponse }) => {
			if (event.type === "install") {
				if (state && state.originalRequest && state.originalRequest instanceof Request) {
					const url = state.originalRequest.url;
					if (cachedResponse) this.notUpdatedURLs.push(url);
					else this.updatedURLs.push(url);
				}
			}
			return cachedResponse;
		};
	}
};
// node_modules/workbox-precaching/utils/PrecacheCacheKeyPlugin.js
/**
* A plugin, designed to be used with PrecacheController, to translate URLs into
* the corresponding cache key, based on the current revision info.
*
* @private
*/
var PrecacheCacheKeyPlugin = class {
	constructor({ precacheController }) {
		this.cacheKeyWillBeUsed = async ({ request, params }) => {
			const cacheKey = (params === null || params === void 0 ? void 0 : params.cacheKey) || this._precacheController.getCacheKeyForURL(request.url);
			return cacheKey ? new Request(cacheKey, { headers: request.headers }) : request;
		};
		this._precacheController = precacheController;
	}
};
// node_modules/workbox-strategies/_version.js
try {
	self["workbox:strategies:7.4.0"] && _();
} catch (e) {}
// node_modules/workbox-strategies/StrategyHandler.js
function toRequest(input) {
	return typeof input === "string" ? new Request(input) : input;
}
/**
* A class created every time a Strategy instance calls
* {@link workbox-strategies.Strategy~handle} or
* {@link workbox-strategies.Strategy~handleAll} that wraps all fetch and
* cache actions around plugin callbacks and keeps track of when the strategy
* is "done" (i.e. all added `event.waitUntil()` promises have resolved).
*
* @memberof workbox-strategies
*/
var StrategyHandler = class {
	/**
	* Creates a new instance associated with the passed strategy and event
	* that's handling the request.
	*
	* The constructor also initializes the state that will be passed to each of
	* the plugins handling this request.
	*
	* @param {workbox-strategies.Strategy} strategy
	* @param {Object} options
	* @param {Request|string} options.request A request to run this strategy for.
	* @param {ExtendableEvent} options.event The event associated with the
	*     request.
	* @param {URL} [options.url]
	* @param {*} [options.params] The return value from the
	*     {@link workbox-routing~matchCallback} (if applicable).
	*/
	constructor(strategy, options) {
		this._cacheKeys = {};
		Object.assign(this, options);
		this.event = options.event;
		this._strategy = strategy;
		this._handlerDeferred = new Deferred$1();
		this._extendLifetimePromises = [];
		this._plugins = [...strategy.plugins];
		this._pluginStateMap = /* @__PURE__ */ new Map();
		for (const plugin of this._plugins) this._pluginStateMap.set(plugin, {});
		this.event.waitUntil(this._handlerDeferred.promise);
	}
	/**
	* Fetches a given request (and invokes any applicable plugin callback
	* methods) using the `fetchOptions` (for non-navigation requests) and
	* `plugins` defined on the `Strategy` object.
	*
	* The following plugin lifecycle methods are invoked when using this method:
	* - `requestWillFetch()`
	* - `fetchDidSucceed()`
	* - `fetchDidFail()`
	*
	* @param {Request|string} input The URL or request to fetch.
	* @return {Promise<Response>}
	*/
	async fetch(input) {
		const { event } = this;
		let request = toRequest(input);
		if (request.mode === "navigate" && event instanceof FetchEvent && event.preloadResponse) {
			const possiblePreloadResponse = await event.preloadResponse;
			if (possiblePreloadResponse) return possiblePreloadResponse;
		}
		const originalRequest = this.hasCallback("fetchDidFail") ? request.clone() : null;
		try {
			for (const cb of this.iterateCallbacks("requestWillFetch")) request = await cb({
				request: request.clone(),
				event
			});
		} catch (err) {
			if (err instanceof Error) throw new WorkboxError("plugin-error-request-will-fetch", { thrownErrorMessage: err.message });
		}
		const pluginFilteredRequest = request.clone();
		try {
			let fetchResponse;
			fetchResponse = await fetch(request, request.mode === "navigate" ? void 0 : this._strategy.fetchOptions);
			for (const callback of this.iterateCallbacks("fetchDidSucceed")) fetchResponse = await callback({
				event,
				request: pluginFilteredRequest,
				response: fetchResponse
			});
			return fetchResponse;
		} catch (error) {
			if (originalRequest) await this.runCallbacks("fetchDidFail", {
				error,
				event,
				originalRequest: originalRequest.clone(),
				request: pluginFilteredRequest.clone()
			});
			throw error;
		}
	}
	/**
	* Calls `this.fetch()` and (in the background) runs `this.cachePut()` on
	* the response generated by `this.fetch()`.
	*
	* The call to `this.cachePut()` automatically invokes `this.waitUntil()`,
	* so you do not have to manually call `waitUntil()` on the event.
	*
	* @param {Request|string} input The request or URL to fetch and cache.
	* @return {Promise<Response>}
	*/
	async fetchAndCachePut(input) {
		const response = await this.fetch(input);
		const responseClone = response.clone();
		this.waitUntil(this.cachePut(input, responseClone));
		return response;
	}
	/**
	* Matches a request from the cache (and invokes any applicable plugin
	* callback methods) using the `cacheName`, `matchOptions`, and `plugins`
	* defined on the strategy object.
	*
	* The following plugin lifecycle methods are invoked when using this method:
	* - cacheKeyWillBeUsed()
	* - cachedResponseWillBeUsed()
	*
	* @param {Request|string} key The Request or URL to use as the cache key.
	* @return {Promise<Response|undefined>} A matching response, if found.
	*/
	async cacheMatch(key) {
		const request = toRequest(key);
		let cachedResponse;
		const { cacheName, matchOptions } = this._strategy;
		const effectiveRequest = await this.getCacheKey(request, "read");
		const multiMatchOptions = Object.assign(Object.assign({}, matchOptions), { cacheName });
		cachedResponse = await caches.match(effectiveRequest, multiMatchOptions);
		for (const callback of this.iterateCallbacks("cachedResponseWillBeUsed")) cachedResponse = await callback({
			cacheName,
			matchOptions,
			cachedResponse,
			request: effectiveRequest,
			event: this.event
		}) || void 0;
		return cachedResponse;
	}
	/**
	* Puts a request/response pair in the cache (and invokes any applicable
	* plugin callback methods) using the `cacheName` and `plugins` defined on
	* the strategy object.
	*
	* The following plugin lifecycle methods are invoked when using this method:
	* - cacheKeyWillBeUsed()
	* - cacheWillUpdate()
	* - cacheDidUpdate()
	*
	* @param {Request|string} key The request or URL to use as the cache key.
	* @param {Response} response The response to cache.
	* @return {Promise<boolean>} `false` if a cacheWillUpdate caused the response
	* not be cached, and `true` otherwise.
	*/
	async cachePut(key, response) {
		const request = toRequest(key);
		await timeout(0);
		const effectiveRequest = await this.getCacheKey(request, "write");
		if (!response) throw new WorkboxError("cache-put-with-no-response", { url: getFriendlyURL(effectiveRequest.url) });
		const responseToCache = await this._ensureResponseSafeToCache(response);
		if (!responseToCache) return false;
		const { cacheName, matchOptions } = this._strategy;
		const cache = await self.caches.open(cacheName);
		const hasCacheUpdateCallback = this.hasCallback("cacheDidUpdate");
		const oldResponse = hasCacheUpdateCallback ? await cacheMatchIgnoreParams(cache, effectiveRequest.clone(), ["__WB_REVISION__"], matchOptions) : null;
		try {
			await cache.put(effectiveRequest, hasCacheUpdateCallback ? responseToCache.clone() : responseToCache);
		} catch (error) {
			if (error instanceof Error) {
				if (error.name === "QuotaExceededError") await executeQuotaErrorCallbacks();
				throw error;
			}
		}
		for (const callback of this.iterateCallbacks("cacheDidUpdate")) await callback({
			cacheName,
			oldResponse,
			newResponse: responseToCache.clone(),
			request: effectiveRequest,
			event: this.event
		});
		return true;
	}
	/**
	* Checks the list of plugins for the `cacheKeyWillBeUsed` callback, and
	* executes any of those callbacks found in sequence. The final `Request`
	* object returned by the last plugin is treated as the cache key for cache
	* reads and/or writes. If no `cacheKeyWillBeUsed` plugin callbacks have
	* been registered, the passed request is returned unmodified
	*
	* @param {Request} request
	* @param {string} mode
	* @return {Promise<Request>}
	*/
	async getCacheKey(request, mode) {
		const key = `${request.url} | ${mode}`;
		if (!this._cacheKeys[key]) {
			let effectiveRequest = request;
			for (const callback of this.iterateCallbacks("cacheKeyWillBeUsed")) effectiveRequest = toRequest(await callback({
				mode,
				request: effectiveRequest,
				event: this.event,
				params: this.params
			}));
			this._cacheKeys[key] = effectiveRequest;
		}
		return this._cacheKeys[key];
	}
	/**
	* Returns true if the strategy has at least one plugin with the given
	* callback.
	*
	* @param {string} name The name of the callback to check for.
	* @return {boolean}
	*/
	hasCallback(name) {
		for (const plugin of this._strategy.plugins) if (name in plugin) return true;
		return false;
	}
	/**
	* Runs all plugin callbacks matching the given name, in order, passing the
	* given param object (merged ith the current plugin state) as the only
	* argument.
	*
	* Note: since this method runs all plugins, it's not suitable for cases
	* where the return value of a callback needs to be applied prior to calling
	* the next callback. See
	* {@link workbox-strategies.StrategyHandler#iterateCallbacks}
	* below for how to handle that case.
	*
	* @param {string} name The name of the callback to run within each plugin.
	* @param {Object} param The object to pass as the first (and only) param
	*     when executing each callback. This object will be merged with the
	*     current plugin state prior to callback execution.
	*/
	async runCallbacks(name, param) {
		for (const callback of this.iterateCallbacks(name)) await callback(param);
	}
	/**
	* Accepts a callback and returns an iterable of matching plugin callbacks,
	* where each callback is wrapped with the current handler state (i.e. when
	* you call each callback, whatever object parameter you pass it will
	* be merged with the plugin's current state).
	*
	* @param {string} name The name fo the callback to run
	* @return {Array<Function>}
	*/
	*iterateCallbacks(name) {
		for (const plugin of this._strategy.plugins) if (typeof plugin[name] === "function") {
			const state = this._pluginStateMap.get(plugin);
			const statefulCallback = (param) => {
				const statefulParam = Object.assign(Object.assign({}, param), { state });
				return plugin[name](statefulParam);
			};
			yield statefulCallback;
		}
	}
	/**
	* Adds a promise to the
	* [extend lifetime promises]{@link https://w3c.github.io/ServiceWorker/#extendableevent-extend-lifetime-promises}
	* of the event associated with the request being handled (usually a
	* `FetchEvent`).
	*
	* Note: you can await
	* {@link workbox-strategies.StrategyHandler~doneWaiting}
	* to know when all added promises have settled.
	*
	* @param {Promise} promise A promise to add to the extend lifetime promises
	*     of the event that triggered the request.
	*/
	waitUntil(promise) {
		this._extendLifetimePromises.push(promise);
		return promise;
	}
	/**
	* Returns a promise that resolves once all promises passed to
	* {@link workbox-strategies.StrategyHandler~waitUntil}
	* have settled.
	*
	* Note: any work done after `doneWaiting()` settles should be manually
	* passed to an event's `waitUntil()` method (not this handler's
	* `waitUntil()` method), otherwise the service worker thread may be killed
	* prior to your work completing.
	*/
	async doneWaiting() {
		while (this._extendLifetimePromises.length) {
			const promises = this._extendLifetimePromises.splice(0);
			const firstRejection = (await Promise.allSettled(promises)).find((i) => i.status === "rejected");
			if (firstRejection) throw firstRejection.reason;
		}
	}
	/**
	* Stops running the strategy and immediately resolves any pending
	* `waitUntil()` promises.
	*/
	destroy() {
		this._handlerDeferred.resolve(null);
	}
	/**
	* This method will call cacheWillUpdate on the available plugins (or use
	* status === 200) to determine if the Response is safe and valid to cache.
	*
	* @param {Request} options.request
	* @param {Response} options.response
	* @return {Promise<Response|undefined>}
	*
	* @private
	*/
	async _ensureResponseSafeToCache(response) {
		let responseToCache = response;
		let pluginsUsed = false;
		for (const callback of this.iterateCallbacks("cacheWillUpdate")) {
			responseToCache = await callback({
				request: this.request,
				response: responseToCache,
				event: this.event
			}) || void 0;
			pluginsUsed = true;
			if (!responseToCache) break;
		}
		if (!pluginsUsed) {
			if (responseToCache && responseToCache.status !== 200) responseToCache = void 0;
		}
		return responseToCache;
	}
};
// node_modules/workbox-strategies/Strategy.js
/**
* An abstract base class that all other strategy classes must extend from:
*
* @memberof workbox-strategies
*/
var Strategy = class {
	/**
	* Creates a new instance of the strategy and sets all documented option
	* properties as public instance properties.
	*
	* Note: if a custom strategy class extends the base Strategy class and does
	* not need more than these properties, it does not need to define its own
	* constructor.
	*
	* @param {Object} [options]
	* @param {string} [options.cacheName] Cache name to store and retrieve
	* requests. Defaults to the cache names provided by
	* {@link workbox-core.cacheNames}.
	* @param {Array<Object>} [options.plugins] [Plugins]{@link https://developers.google.com/web/tools/workbox/guides/using-plugins}
	* to use in conjunction with this caching strategy.
	* @param {Object} [options.fetchOptions] Values passed along to the
	* [`init`](https://developer.mozilla.org/en-US/docs/Web/API/WindowOrWorkerGlobalScope/fetch#Parameters)
	* of [non-navigation](https://github.com/GoogleChrome/workbox/issues/1796)
	* `fetch()` requests made by this strategy.
	* @param {Object} [options.matchOptions] The
	* [`CacheQueryOptions`]{@link https://w3c.github.io/ServiceWorker/#dictdef-cachequeryoptions}
	* for any `cache.match()` or `cache.put()` calls made by this strategy.
	*/
	constructor(options = {}) {
		/**
		* Cache name to store and retrieve
		* requests. Defaults to the cache names provided by
		* {@link workbox-core.cacheNames}.
		*
		* @type {string}
		*/
		this.cacheName = cacheNames.getRuntimeName(options.cacheName);
		/**
		* The list
		* [Plugins]{@link https://developers.google.com/web/tools/workbox/guides/using-plugins}
		* used by this strategy.
		*
		* @type {Array<Object>}
		*/
		this.plugins = options.plugins || [];
		/**
		* Values passed along to the
		* [`init`]{@link https://developer.mozilla.org/en-US/docs/Web/API/WindowOrWorkerGlobalScope/fetch#Parameters}
		* of all fetch() requests made by this strategy.
		*
		* @type {Object}
		*/
		this.fetchOptions = options.fetchOptions;
		/**
		* The
		* [`CacheQueryOptions`]{@link https://w3c.github.io/ServiceWorker/#dictdef-cachequeryoptions}
		* for any `cache.match()` or `cache.put()` calls made by this strategy.
		*
		* @type {Object}
		*/
		this.matchOptions = options.matchOptions;
	}
	/**
	* Perform a request strategy and returns a `Promise` that will resolve with
	* a `Response`, invoking all relevant plugin callbacks.
	*
	* When a strategy instance is registered with a Workbox
	* {@link workbox-routing.Route}, this method is automatically
	* called when the route matches.
	*
	* Alternatively, this method can be used in a standalone `FetchEvent`
	* listener by passing it to `event.respondWith()`.
	*
	* @param {FetchEvent|Object} options A `FetchEvent` or an object with the
	*     properties listed below.
	* @param {Request|string} options.request A request to run this strategy for.
	* @param {ExtendableEvent} options.event The event associated with the
	*     request.
	* @param {URL} [options.url]
	* @param {*} [options.params]
	*/
	handle(options) {
		const [responseDone] = this.handleAll(options);
		return responseDone;
	}
	/**
	* Similar to {@link workbox-strategies.Strategy~handle}, but
	* instead of just returning a `Promise` that resolves to a `Response` it
	* it will return an tuple of `[response, done]` promises, where the former
	* (`response`) is equivalent to what `handle()` returns, and the latter is a
	* Promise that will resolve once any promises that were added to
	* `event.waitUntil()` as part of performing the strategy have completed.
	*
	* You can await the `done` promise to ensure any extra work performed by
	* the strategy (usually caching responses) completes successfully.
	*
	* @param {FetchEvent|Object} options A `FetchEvent` or an object with the
	*     properties listed below.
	* @param {Request|string} options.request A request to run this strategy for.
	* @param {ExtendableEvent} options.event The event associated with the
	*     request.
	* @param {URL} [options.url]
	* @param {*} [options.params]
	* @return {Array<Promise>} A tuple of [response, done]
	*     promises that can be used to determine when the response resolves as
	*     well as when the handler has completed all its work.
	*/
	handleAll(options) {
		if (options instanceof FetchEvent) options = {
			event: options,
			request: options.request
		};
		const event = options.event;
		const request = typeof options.request === "string" ? new Request(options.request) : options.request;
		const params = "params" in options ? options.params : void 0;
		const handler = new StrategyHandler(this, {
			event,
			request,
			params
		});
		const responseDone = this._getResponse(handler, request, event);
		return [responseDone, this._awaitComplete(responseDone, handler, request, event)];
	}
	async _getResponse(handler, request, event) {
		await handler.runCallbacks("handlerWillStart", {
			event,
			request
		});
		let response = void 0;
		try {
			response = await this._handle(request, handler);
			if (!response || response.type === "error") throw new WorkboxError("no-response", { url: request.url });
		} catch (error) {
			if (error instanceof Error) for (const callback of handler.iterateCallbacks("handlerDidError")) {
				response = await callback({
					error,
					event,
					request
				});
				if (response) break;
			}
			if (!response) throw error;
		}
		for (const callback of handler.iterateCallbacks("handlerWillRespond")) response = await callback({
			event,
			request,
			response
		});
		return response;
	}
	async _awaitComplete(responseDone, handler, request, event) {
		let response;
		let error;
		try {
			response = await responseDone;
		} catch (error) {}
		try {
			await handler.runCallbacks("handlerDidRespond", {
				event,
				request,
				response
			});
			await handler.doneWaiting();
		} catch (waitUntilError) {
			if (waitUntilError instanceof Error) error = waitUntilError;
		}
		await handler.runCallbacks("handlerDidComplete", {
			event,
			request,
			response,
			error
		});
		handler.destroy();
		if (error) throw error;
	}
};
/**
* Classes extending the `Strategy` based class should implement this method,
* and leverage the {@link workbox-strategies.StrategyHandler}
* arg to perform all fetching and cache logic, which will ensure all relevant
* cache, cache options, fetch options and plugins are used (per the current
* strategy instance).
*
* @name _handle
* @instance
* @abstract
* @function
* @param {Request} request
* @param {workbox-strategies.StrategyHandler} handler
* @return {Promise<Response>}
*
* @memberof workbox-strategies.Strategy
*/
// node_modules/workbox-precaching/PrecacheStrategy.js
/**
* A {@link workbox-strategies.Strategy} implementation
* specifically designed to work with
* {@link workbox-precaching.PrecacheController}
* to both cache and fetch precached assets.
*
* Note: an instance of this class is created automatically when creating a
* `PrecacheController`; it's generally not necessary to create this yourself.
*
* @extends workbox-strategies.Strategy
* @memberof workbox-precaching
*/
var PrecacheStrategy = class PrecacheStrategy extends Strategy {
	/**
	*
	* @param {Object} [options]
	* @param {string} [options.cacheName] Cache name to store and retrieve
	* requests. Defaults to the cache names provided by
	* {@link workbox-core.cacheNames}.
	* @param {Array<Object>} [options.plugins] {@link https://developers.google.com/web/tools/workbox/guides/using-plugins|Plugins}
	* to use in conjunction with this caching strategy.
	* @param {Object} [options.fetchOptions] Values passed along to the
	* {@link https://developer.mozilla.org/en-US/docs/Web/API/WindowOrWorkerGlobalScope/fetch#Parameters|init}
	* of all fetch() requests made by this strategy.
	* @param {Object} [options.matchOptions] The
	* {@link https://w3c.github.io/ServiceWorker/#dictdef-cachequeryoptions|CacheQueryOptions}
	* for any `cache.match()` or `cache.put()` calls made by this strategy.
	* @param {boolean} [options.fallbackToNetwork=true] Whether to attempt to
	* get the response from the network if there's a precache miss.
	*/
	constructor(options = {}) {
		options.cacheName = cacheNames.getPrecacheName(options.cacheName);
		super(options);
		this._fallbackToNetwork = options.fallbackToNetwork === false ? false : true;
		this.plugins.push(PrecacheStrategy.copyRedirectedCacheableResponsesPlugin);
	}
	/**
	* @private
	* @param {Request|string} request A request to run this strategy for.
	* @param {workbox-strategies.StrategyHandler} handler The event that
	*     triggered the request.
	* @return {Promise<Response>}
	*/
	async _handle(request, handler) {
		const response = await handler.cacheMatch(request);
		if (response) return response;
		if (handler.event && handler.event.type === "install") return await this._handleInstall(request, handler);
		return await this._handleFetch(request, handler);
	}
	async _handleFetch(request, handler) {
		let response;
		const params = handler.params || {};
		if (this._fallbackToNetwork) {
			const integrityInManifest = params.integrity;
			const integrityInRequest = request.integrity;
			const noIntegrityConflict = !integrityInRequest || integrityInRequest === integrityInManifest;
			response = await handler.fetch(new Request(request, { integrity: request.mode !== "no-cors" ? integrityInRequest || integrityInManifest : void 0 }));
			if (integrityInManifest && noIntegrityConflict && request.mode !== "no-cors") {
				this._useDefaultCacheabilityPluginIfNeeded();
				await handler.cachePut(request, response.clone());
			}
		} else throw new WorkboxError("missing-precache-entry", {
			cacheName: this.cacheName,
			url: request.url
		});
		return response;
	}
	async _handleInstall(request, handler) {
		this._useDefaultCacheabilityPluginIfNeeded();
		const response = await handler.fetch(request);
		if (!await handler.cachePut(request, response.clone())) throw new WorkboxError("bad-precaching-response", {
			url: request.url,
			status: response.status
		});
		return response;
	}
	/**
	* This method is complex, as there a number of things to account for:
	*
	* The `plugins` array can be set at construction, and/or it might be added to
	* to at any time before the strategy is used.
	*
	* At the time the strategy is used (i.e. during an `install` event), there
	* needs to be at least one plugin that implements `cacheWillUpdate` in the
	* array, other than `copyRedirectedCacheableResponsesPlugin`.
	*
	* - If this method is called and there are no suitable `cacheWillUpdate`
	* plugins, we need to add `defaultPrecacheCacheabilityPlugin`.
	*
	* - If this method is called and there is exactly one `cacheWillUpdate`, then
	* we don't have to do anything (this might be a previously added
	* `defaultPrecacheCacheabilityPlugin`, or it might be a custom plugin).
	*
	* - If this method is called and there is more than one `cacheWillUpdate`,
	* then we need to check if one is `defaultPrecacheCacheabilityPlugin`. If so,
	* we need to remove it. (This situation is unlikely, but it could happen if
	* the strategy is used multiple times, the first without a `cacheWillUpdate`,
	* and then later on after manually adding a custom `cacheWillUpdate`.)
	*
	* See https://github.com/GoogleChrome/workbox/issues/2737 for more context.
	*
	* @private
	*/
	_useDefaultCacheabilityPluginIfNeeded() {
		let defaultPluginIndex = null;
		let cacheWillUpdatePluginCount = 0;
		for (const [index, plugin] of this.plugins.entries()) {
			if (plugin === PrecacheStrategy.copyRedirectedCacheableResponsesPlugin) continue;
			if (plugin === PrecacheStrategy.defaultPrecacheCacheabilityPlugin) defaultPluginIndex = index;
			if (plugin.cacheWillUpdate) cacheWillUpdatePluginCount++;
		}
		if (cacheWillUpdatePluginCount === 0) this.plugins.push(PrecacheStrategy.defaultPrecacheCacheabilityPlugin);
		else if (cacheWillUpdatePluginCount > 1 && defaultPluginIndex !== null) this.plugins.splice(defaultPluginIndex, 1);
	}
};
PrecacheStrategy.defaultPrecacheCacheabilityPlugin = { async cacheWillUpdate({ response }) {
	if (!response || response.status >= 400) return null;
	return response;
} };
PrecacheStrategy.copyRedirectedCacheableResponsesPlugin = { async cacheWillUpdate({ response }) {
	return response.redirected ? await copyResponse(response) : response;
} };
// node_modules/workbox-precaching/PrecacheController.js
/**
* Performs efficient precaching of assets.
*
* @memberof workbox-precaching
*/
var PrecacheController = class {
	/**
	* Create a new PrecacheController.
	*
	* @param {Object} [options]
	* @param {string} [options.cacheName] The cache to use for precaching.
	* @param {string} [options.plugins] Plugins to use when precaching as well
	* as responding to fetch events for precached assets.
	* @param {boolean} [options.fallbackToNetwork=true] Whether to attempt to
	* get the response from the network if there's a precache miss.
	*/
	constructor({ cacheName, plugins = [], fallbackToNetwork = true } = {}) {
		this._urlsToCacheKeys = /* @__PURE__ */ new Map();
		this._urlsToCacheModes = /* @__PURE__ */ new Map();
		this._cacheKeysToIntegrities = /* @__PURE__ */ new Map();
		this._strategy = new PrecacheStrategy({
			cacheName: cacheNames.getPrecacheName(cacheName),
			plugins: [...plugins, new PrecacheCacheKeyPlugin({ precacheController: this })],
			fallbackToNetwork
		});
		this.install = this.install.bind(this);
		this.activate = this.activate.bind(this);
	}
	/**
	* @type {workbox-precaching.PrecacheStrategy} The strategy created by this controller and
	* used to cache assets and respond to fetch events.
	*/
	get strategy() {
		return this._strategy;
	}
	/**
	* Adds items to the precache list, removing any duplicates and
	* stores the files in the
	* {@link workbox-core.cacheNames|"precache cache"} when the service
	* worker installs.
	*
	* This method can be called multiple times.
	*
	* @param {Array<Object|string>} [entries=[]] Array of entries to precache.
	*/
	precache(entries) {
		this.addToCacheList(entries);
		if (!this._installAndActiveListenersAdded) {
			self.addEventListener("install", this.install);
			self.addEventListener("activate", this.activate);
			this._installAndActiveListenersAdded = true;
		}
	}
	/**
	* This method will add items to the precache list, removing duplicates
	* and ensuring the information is valid.
	*
	* @param {Array<workbox-precaching.PrecacheController.PrecacheEntry|string>} entries
	*     Array of entries to precache.
	*/
	addToCacheList(entries) {
		const urlsToWarnAbout = [];
		for (const entry of entries) {
			if (typeof entry === "string") urlsToWarnAbout.push(entry);
			else if (entry && entry.revision === void 0) urlsToWarnAbout.push(entry.url);
			const { cacheKey, url } = createCacheKey(entry);
			const cacheMode = typeof entry !== "string" && entry.revision ? "reload" : "default";
			if (this._urlsToCacheKeys.has(url) && this._urlsToCacheKeys.get(url) !== cacheKey) throw new WorkboxError("add-to-cache-list-conflicting-entries", {
				firstEntry: this._urlsToCacheKeys.get(url),
				secondEntry: cacheKey
			});
			if (typeof entry !== "string" && entry.integrity) {
				if (this._cacheKeysToIntegrities.has(cacheKey) && this._cacheKeysToIntegrities.get(cacheKey) !== entry.integrity) throw new WorkboxError("add-to-cache-list-conflicting-integrities", { url });
				this._cacheKeysToIntegrities.set(cacheKey, entry.integrity);
			}
			this._urlsToCacheKeys.set(url, cacheKey);
			this._urlsToCacheModes.set(url, cacheMode);
			if (urlsToWarnAbout.length > 0) {
				const warningMessage = `Workbox is precaching URLs without revision info: ${urlsToWarnAbout.join(", ")}\nThis is generally NOT safe. Learn more at https://bit.ly/wb-precache`;
				console.warn(warningMessage);
			}
		}
	}
	/**
	* Precaches new and updated assets. Call this method from the service worker
	* install event.
	*
	* Note: this method calls `event.waitUntil()` for you, so you do not need
	* to call it yourself in your event handlers.
	*
	* @param {ExtendableEvent} event
	* @return {Promise<workbox-precaching.InstallResult>}
	*/
	install(event) {
		return waitUntil(event, async () => {
			const installReportPlugin = new PrecacheInstallReportPlugin();
			this.strategy.plugins.push(installReportPlugin);
			for (const [url, cacheKey] of this._urlsToCacheKeys) {
				const integrity = this._cacheKeysToIntegrities.get(cacheKey);
				const cacheMode = this._urlsToCacheModes.get(url);
				const request = new Request(url, {
					integrity,
					cache: cacheMode,
					credentials: "same-origin"
				});
				await Promise.all(this.strategy.handleAll({
					params: { cacheKey },
					request,
					event
				}));
			}
			const { updatedURLs, notUpdatedURLs } = installReportPlugin;
			return {
				updatedURLs,
				notUpdatedURLs
			};
		});
	}
	/**
	* Deletes assets that are no longer present in the current precache manifest.
	* Call this method from the service worker activate event.
	*
	* Note: this method calls `event.waitUntil()` for you, so you do not need
	* to call it yourself in your event handlers.
	*
	* @param {ExtendableEvent} event
	* @return {Promise<workbox-precaching.CleanupResult>}
	*/
	activate(event) {
		return waitUntil(event, async () => {
			const cache = await self.caches.open(this.strategy.cacheName);
			const currentlyCachedRequests = await cache.keys();
			const expectedCacheKeys = new Set(this._urlsToCacheKeys.values());
			const deletedURLs = [];
			for (const request of currentlyCachedRequests) if (!expectedCacheKeys.has(request.url)) {
				await cache.delete(request);
				deletedURLs.push(request.url);
			}
			return { deletedURLs };
		});
	}
	/**
	* Returns a mapping of a precached URL to the corresponding cache key, taking
	* into account the revision information for the URL.
	*
	* @return {Map<string, string>} A URL to cache key mapping.
	*/
	getURLsToCacheKeys() {
		return this._urlsToCacheKeys;
	}
	/**
	* Returns a list of all the URLs that have been precached by the current
	* service worker.
	*
	* @return {Array<string>} The precached URLs.
	*/
	getCachedURLs() {
		return [...this._urlsToCacheKeys.keys()];
	}
	/**
	* Returns the cache key used for storing a given URL. If that URL is
	* unversioned, like `/index.html', then the cache key will be the original
	* URL with a search parameter appended to it.
	*
	* @param {string} url A URL whose cache key you want to look up.
	* @return {string} The versioned URL that corresponds to a cache key
	* for the original URL, or undefined if that URL isn't precached.
	*/
	getCacheKeyForURL(url) {
		const urlObject = new URL(url, location.href);
		return this._urlsToCacheKeys.get(urlObject.href);
	}
	/**
	* @param {string} url A cache key whose SRI you want to look up.
	* @return {string} The subresource integrity associated with the cache key,
	* or undefined if it's not set.
	*/
	getIntegrityForCacheKey(cacheKey) {
		return this._cacheKeysToIntegrities.get(cacheKey);
	}
	/**
	* This acts as a drop-in replacement for
	* [`cache.match()`](https://developer.mozilla.org/en-US/docs/Web/API/Cache/match)
	* with the following differences:
	*
	* - It knows what the name of the precache is, and only checks in that cache.
	* - It allows you to pass in an "original" URL without versioning parameters,
	* and it will automatically look up the correct cache key for the currently
	* active revision of that URL.
	*
	* E.g., `matchPrecache('index.html')` will find the correct precached
	* response for the currently active service worker, even if the actual cache
	* key is `'/index.html?__WB_REVISION__=1234abcd'`.
	*
	* @param {string|Request} request The key (without revisioning parameters)
	* to look up in the precache.
	* @return {Promise<Response|undefined>}
	*/
	async matchPrecache(request) {
		const url = request instanceof Request ? request.url : request;
		const cacheKey = this.getCacheKeyForURL(url);
		if (cacheKey) return (await self.caches.open(this.strategy.cacheName)).match(cacheKey);
	}
	/**
	* Returns a function that looks up `url` in the precache (taking into
	* account revision information), and returns the corresponding `Response`.
	*
	* @param {string} url The precached URL which will be used to lookup the
	* `Response`.
	* @return {workbox-routing~handlerCallback}
	*/
	createHandlerBoundToURL(url) {
		const cacheKey = this.getCacheKeyForURL(url);
		if (!cacheKey) throw new WorkboxError("non-precached-url", { url });
		return (options) => {
			options.request = new Request(url);
			options.params = Object.assign({ cacheKey }, options.params);
			return this.strategy.handle(options);
		};
	}
};
// node_modules/workbox-precaching/utils/getOrCreatePrecacheController.js
var precacheController;
/**
* @return {PrecacheController}
* @private
*/
var getOrCreatePrecacheController = () => {
	if (!precacheController) precacheController = new PrecacheController();
	return precacheController;
};
// node_modules/workbox-routing/_version.js
try {
	self["workbox:routing:7.4.0"] && _();
} catch (e) {}
// node_modules/workbox-routing/utils/normalizeHandler.js
/**
* @param {function()|Object} handler Either a function, or an object with a
* 'handle' method.
* @return {Object} An object with a handle method.
*
* @private
*/
var normalizeHandler = (handler) => {
	if (handler && typeof handler === "object") return handler;
	else return { handle: handler };
};
// node_modules/workbox-routing/Route.js
/**
* A `Route` consists of a pair of callback functions, "match" and "handler".
* The "match" callback determine if a route should be used to "handle" a
* request by returning a non-falsy value if it can. The "handler" callback
* is called when there is a match and should return a Promise that resolves
* to a `Response`.
*
* @memberof workbox-routing
*/
var Route = class {
	/**
	* Constructor for Route class.
	*
	* @param {workbox-routing~matchCallback} match
	* A callback function that determines whether the route matches a given
	* `fetch` event by returning a non-falsy value.
	* @param {workbox-routing~handlerCallback} handler A callback
	* function that returns a Promise resolving to a Response.
	* @param {string} [method='GET'] The HTTP method to match the Route
	* against.
	*/
	constructor(match, handler, method = "GET") {
		this.handler = normalizeHandler(handler);
		this.match = match;
		this.method = method;
	}
	/**
	*
	* @param {workbox-routing-handlerCallback} handler A callback
	* function that returns a Promise resolving to a Response
	*/
	setCatchHandler(handler) {
		this.catchHandler = normalizeHandler(handler);
	}
};
// node_modules/workbox-routing/RegExpRoute.js
/**
* RegExpRoute makes it easy to create a regular expression based
* {@link workbox-routing.Route}.
*
* For same-origin requests the RegExp only needs to match part of the URL. For
* requests against third-party servers, you must define a RegExp that matches
* the start of the URL.
*
* @memberof workbox-routing
* @extends workbox-routing.Route
*/
var RegExpRoute = class extends Route {
	/**
	* If the regular expression contains
	* [capture groups]{@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp#grouping-back-references},
	* the captured values will be passed to the
	* {@link workbox-routing~handlerCallback} `params`
	* argument.
	*
	* @param {RegExp} regExp The regular expression to match against URLs.
	* @param {workbox-routing~handlerCallback} handler A callback
	* function that returns a Promise resulting in a Response.
	* @param {string} [method='GET'] The HTTP method to match the Route
	* against.
	*/
	constructor(regExp, handler, method) {
		const match = ({ url }) => {
			const result = regExp.exec(url.href);
			if (!result) return;
			if (url.origin !== location.origin && result.index !== 0) return;
			return result.slice(1);
		};
		super(match, handler, method);
	}
};
// node_modules/workbox-routing/Router.js
/**
* The Router can be used to process a `FetchEvent` using one or more
* {@link workbox-routing.Route}, responding with a `Response` if
* a matching route exists.
*
* If no route matches a given a request, the Router will use a "default"
* handler if one is defined.
*
* Should the matching Route throw an error, the Router will use a "catch"
* handler if one is defined to gracefully deal with issues and respond with a
* Request.
*
* If a request matches multiple routes, the **earliest** registered route will
* be used to respond to the request.
*
* @memberof workbox-routing
*/
var Router = class {
	/**
	* Initializes a new Router.
	*/
	constructor() {
		this._routes = /* @__PURE__ */ new Map();
		this._defaultHandlerMap = /* @__PURE__ */ new Map();
	}
	/**
	* @return {Map<string, Array<workbox-routing.Route>>} routes A `Map` of HTTP
	* method name ('GET', etc.) to an array of all the corresponding `Route`
	* instances that are registered.
	*/
	get routes() {
		return this._routes;
	}
	/**
	* Adds a fetch event listener to respond to events when a route matches
	* the event's request.
	*/
	addFetchListener() {
		self.addEventListener("fetch", ((event) => {
			const { request } = event;
			const responsePromise = this.handleRequest({
				request,
				event
			});
			if (responsePromise) event.respondWith(responsePromise);
		}));
	}
	/**
	* Adds a message event listener for URLs to cache from the window.
	* This is useful to cache resources loaded on the page prior to when the
	* service worker started controlling it.
	*
	* The format of the message data sent from the window should be as follows.
	* Where the `urlsToCache` array may consist of URL strings or an array of
	* URL string + `requestInit` object (the same as you'd pass to `fetch()`).
	*
	* ```
	* {
	*   type: 'CACHE_URLS',
	*   payload: {
	*     urlsToCache: [
	*       './script1.js',
	*       './script2.js',
	*       ['./script3.js', {mode: 'no-cors'}],
	*     ],
	*   },
	* }
	* ```
	*/
	addCacheListener() {
		self.addEventListener("message", ((event) => {
			if (event.data && event.data.type === "CACHE_URLS") {
				const { payload } = event.data;
				const requestPromises = Promise.all(payload.urlsToCache.map((entry) => {
					if (typeof entry === "string") entry = [entry];
					const request = new Request(...entry);
					return this.handleRequest({
						request,
						event
					});
				}));
				event.waitUntil(requestPromises);
				if (event.ports && event.ports[0]) requestPromises.then(() => event.ports[0].postMessage(true));
			}
		}));
	}
	/**
	* Apply the routing rules to a FetchEvent object to get a Response from an
	* appropriate Route's handler.
	*
	* @param {Object} options
	* @param {Request} options.request The request to handle.
	* @param {ExtendableEvent} options.event The event that triggered the
	*     request.
	* @return {Promise<Response>|undefined} A promise is returned if a
	*     registered route can handle the request. If there is no matching
	*     route and there's no `defaultHandler`, `undefined` is returned.
	*/
	handleRequest({ request, event }) {
		const url = new URL(request.url, location.href);
		if (!url.protocol.startsWith("http")) return;
		const sameOrigin = url.origin === location.origin;
		const { params, route } = this.findMatchingRoute({
			event,
			request,
			sameOrigin,
			url
		});
		let handler = route && route.handler;
		const method = request.method;
		if (!handler && this._defaultHandlerMap.has(method)) handler = this._defaultHandlerMap.get(method);
		if (!handler) return;
		let responsePromise;
		try {
			responsePromise = handler.handle({
				url,
				request,
				event,
				params
			});
		} catch (err) {
			responsePromise = Promise.reject(err);
		}
		const catchHandler = route && route.catchHandler;
		if (responsePromise instanceof Promise && (this._catchHandler || catchHandler)) responsePromise = responsePromise.catch(async (err) => {
			if (catchHandler) try {
				return await catchHandler.handle({
					url,
					request,
					event,
					params
				});
			} catch (catchErr) {
				if (catchErr instanceof Error) err = catchErr;
			}
			if (this._catchHandler) return this._catchHandler.handle({
				url,
				request,
				event
			});
			throw err;
		});
		return responsePromise;
	}
	/**
	* Checks a request and URL (and optionally an event) against the list of
	* registered routes, and if there's a match, returns the corresponding
	* route along with any params generated by the match.
	*
	* @param {Object} options
	* @param {URL} options.url
	* @param {boolean} options.sameOrigin The result of comparing `url.origin`
	*     against the current origin.
	* @param {Request} options.request The request to match.
	* @param {Event} options.event The corresponding event.
	* @return {Object} An object with `route` and `params` properties.
	*     They are populated if a matching route was found or `undefined`
	*     otherwise.
	*/
	findMatchingRoute({ url, sameOrigin, request, event }) {
		const routes = this._routes.get(request.method) || [];
		for (const route of routes) {
			let params;
			const matchResult = route.match({
				url,
				sameOrigin,
				request,
				event
			});
			if (matchResult) {
				params = matchResult;
				if (Array.isArray(params) && params.length === 0) params = void 0;
				else if (matchResult.constructor === Object && Object.keys(matchResult).length === 0) params = void 0;
				else if (typeof matchResult === "boolean") params = void 0;
				return {
					route,
					params
				};
			}
		}
		return {};
	}
	/**
	* Define a default `handler` that's called when no routes explicitly
	* match the incoming request.
	*
	* Each HTTP method ('GET', 'POST', etc.) gets its own default handler.
	*
	* Without a default handler, unmatched requests will go against the
	* network as if there were no service worker present.
	*
	* @param {workbox-routing~handlerCallback} handler A callback
	* function that returns a Promise resulting in a Response.
	* @param {string} [method='GET'] The HTTP method to associate with this
	* default handler. Each method has its own default.
	*/
	setDefaultHandler(handler, method = "GET") {
		this._defaultHandlerMap.set(method, normalizeHandler(handler));
	}
	/**
	* If a Route throws an error while handling a request, this `handler`
	* will be called and given a chance to provide a response.
	*
	* @param {workbox-routing~handlerCallback} handler A callback
	* function that returns a Promise resulting in a Response.
	*/
	setCatchHandler(handler) {
		this._catchHandler = normalizeHandler(handler);
	}
	/**
	* Registers a route with the router.
	*
	* @param {workbox-routing.Route} route The route to register.
	*/
	registerRoute(route) {
		if (!this._routes.has(route.method)) this._routes.set(route.method, []);
		this._routes.get(route.method).push(route);
	}
	/**
	* Unregisters a route with the router.
	*
	* @param {workbox-routing.Route} route The route to unregister.
	*/
	unregisterRoute(route) {
		if (!this._routes.has(route.method)) throw new WorkboxError("unregister-route-but-not-found-with-method", { method: route.method });
		const routeIndex = this._routes.get(route.method).indexOf(route);
		if (routeIndex > -1) this._routes.get(route.method).splice(routeIndex, 1);
		else throw new WorkboxError("unregister-route-route-not-registered");
	}
};
// node_modules/workbox-routing/utils/getOrCreateDefaultRouter.js
var defaultRouter;
/**
* Creates a new, singleton Router instance if one does not exist. If one
* does already exist, that instance is returned.
*
* @private
* @return {Router}
*/
var getOrCreateDefaultRouter = () => {
	if (!defaultRouter) {
		defaultRouter = new Router();
		defaultRouter.addFetchListener();
		defaultRouter.addCacheListener();
	}
	return defaultRouter;
};
// node_modules/workbox-routing/registerRoute.js
/**
* Easily register a RegExp, string, or function with a caching
* strategy to a singleton Router instance.
*
* This method will generate a Route for you if needed and
* call {@link workbox-routing.Router#registerRoute}.
*
* @param {RegExp|string|workbox-routing.Route~matchCallback|workbox-routing.Route} capture
* If the capture param is a `Route`, all other arguments will be ignored.
* @param {workbox-routing~handlerCallback} [handler] A callback
* function that returns a Promise resulting in a Response. This parameter
* is required if `capture` is not a `Route` object.
* @param {string} [method='GET'] The HTTP method to match the Route
* against.
* @return {workbox-routing.Route} The generated `Route`.
*
* @memberof workbox-routing
*/
function registerRoute(capture, handler, method) {
	let route;
	if (typeof capture === "string") {
		const captureUrl = new URL(capture, location.href);
		const matchCallback = ({ url }) => {
			return url.href === captureUrl.href;
		};
		route = new Route(matchCallback, handler, method);
	} else if (capture instanceof RegExp) route = new RegExpRoute(capture, handler, method);
	else if (typeof capture === "function") route = new Route(capture, handler, method);
	else if (capture instanceof Route) route = capture;
	else throw new WorkboxError("unsupported-route-type", {
		moduleName: "workbox-routing",
		funcName: "registerRoute",
		paramName: "capture"
	});
	getOrCreateDefaultRouter().registerRoute(route);
	return route;
}
// node_modules/workbox-precaching/utils/removeIgnoredSearchParams.js
/**
* Removes any URL search parameters that should be ignored.
*
* @param {URL} urlObject The original URL.
* @param {Array<RegExp>} ignoreURLParametersMatching RegExps to test against
* each search parameter name. Matches mean that the search parameter should be
* ignored.
* @return {URL} The URL with any ignored search parameters removed.
*
* @private
* @memberof workbox-precaching
*/
function removeIgnoredSearchParams(urlObject, ignoreURLParametersMatching = []) {
	for (const paramName of [...urlObject.searchParams.keys()]) if (ignoreURLParametersMatching.some((regExp) => regExp.test(paramName))) urlObject.searchParams.delete(paramName);
	return urlObject;
}
// node_modules/workbox-precaching/utils/generateURLVariations.js
/**
* Generator function that yields possible variations on the original URL to
* check, one at a time.
*
* @param {string} url
* @param {Object} options
*
* @private
* @memberof workbox-precaching
*/
function* generateURLVariations(url, { ignoreURLParametersMatching = [/^utm_/, /^fbclid$/], directoryIndex = "index.html", cleanURLs = true, urlManipulation } = {}) {
	const urlObject = new URL(url, location.href);
	urlObject.hash = "";
	yield urlObject.href;
	const urlWithoutIgnoredParams = removeIgnoredSearchParams(urlObject, ignoreURLParametersMatching);
	yield urlWithoutIgnoredParams.href;
	if (directoryIndex && urlWithoutIgnoredParams.pathname.endsWith("/")) {
		const directoryURL = new URL(urlWithoutIgnoredParams.href);
		directoryURL.pathname += directoryIndex;
		yield directoryURL.href;
	}
	if (cleanURLs) {
		const cleanURL = new URL(urlWithoutIgnoredParams.href);
		cleanURL.pathname += ".html";
		yield cleanURL.href;
	}
	if (urlManipulation) {
		const additionalURLs = urlManipulation({ url: urlObject });
		for (const urlToAttempt of additionalURLs) yield urlToAttempt.href;
	}
}
// node_modules/workbox-precaching/PrecacheRoute.js
/**
* A subclass of {@link workbox-routing.Route} that takes a
* {@link workbox-precaching.PrecacheController}
* instance and uses it to match incoming requests and handle fetching
* responses from the precache.
*
* @memberof workbox-precaching
* @extends workbox-routing.Route
*/
var PrecacheRoute = class extends Route {
	/**
	* @param {PrecacheController} precacheController A `PrecacheController`
	* instance used to both match requests and respond to fetch events.
	* @param {Object} [options] Options to control how requests are matched
	* against the list of precached URLs.
	* @param {string} [options.directoryIndex=index.html] The `directoryIndex` will
	* check cache entries for a URLs ending with '/' to see if there is a hit when
	* appending the `directoryIndex` value.
	* @param {Array<RegExp>} [options.ignoreURLParametersMatching=[/^utm_/, /^fbclid$/]] An
	* array of regex's to remove search params when looking for a cache match.
	* @param {boolean} [options.cleanURLs=true] The `cleanURLs` option will
	* check the cache for the URL with a `.html` added to the end of the end.
	* @param {workbox-precaching~urlManipulation} [options.urlManipulation]
	* This is a function that should take a URL and return an array of
	* alternative URLs that should be checked for precache matches.
	*/
	constructor(precacheController, options) {
		const match = ({ request }) => {
			const urlsToCacheKeys = precacheController.getURLsToCacheKeys();
			for (const possibleURL of generateURLVariations(request.url, options)) {
				const cacheKey = urlsToCacheKeys.get(possibleURL);
				if (cacheKey) return {
					cacheKey,
					integrity: precacheController.getIntegrityForCacheKey(cacheKey)
				};
			}
		};
		super(match, precacheController.strategy);
	}
};
// node_modules/workbox-precaching/addRoute.js
/**
* Add a `fetch` listener to the service worker that will
* respond to
* [network requests]{@link https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers#Custom_responses_to_requests}
* with precached assets.
*
* Requests for assets that aren't precached, the `FetchEvent` will not be
* responded to, allowing the event to fall through to other `fetch` event
* listeners.
*
* @param {Object} [options] See the {@link workbox-precaching.PrecacheRoute}
* options.
*
* @memberof workbox-precaching
*/
function addRoute(options) {
	registerRoute(new PrecacheRoute(getOrCreatePrecacheController(), options));
}
// node_modules/workbox-precaching/utils/deleteOutdatedCaches.js
var SUBSTRING_TO_FIND = "-precache-";
/**
* Cleans up incompatible precaches that were created by older versions of
* Workbox, by a service worker registered under the current scope.
*
* This is meant to be called as part of the `activate` event.
*
* This should be safe to use as long as you don't include `substringToFind`
* (defaulting to `-precache-`) in your non-precache cache names.
*
* @param {string} currentPrecacheName The cache name currently in use for
* precaching. This cache won't be deleted.
* @param {string} [substringToFind='-precache-'] Cache names which include this
* substring will be deleted (excluding `currentPrecacheName`).
* @return {Array<string>} A list of all the cache names that were deleted.
*
* @private
* @memberof workbox-precaching
*/
var deleteOutdatedCaches = async (currentPrecacheName, substringToFind = SUBSTRING_TO_FIND) => {
	const cacheNamesToDelete = (await self.caches.keys()).filter((cacheName) => {
		return cacheName.includes(substringToFind) && cacheName.includes(self.registration.scope) && cacheName !== currentPrecacheName;
	});
	await Promise.all(cacheNamesToDelete.map((cacheName) => self.caches.delete(cacheName)));
	return cacheNamesToDelete;
};
// node_modules/workbox-precaching/cleanupOutdatedCaches.js
/**
* Adds an `activate` event listener which will clean up incompatible
* precaches that were created by older versions of Workbox.
*
* @memberof workbox-precaching
*/
function cleanupOutdatedCaches() {
	self.addEventListener("activate", ((event) => {
		const cacheName = cacheNames.getPrecacheName();
		event.waitUntil(deleteOutdatedCaches(cacheName).then((cachesDeleted) => {}));
	}));
}
// node_modules/workbox-precaching/createHandlerBoundToURL.js
/**
* Helper function that calls
* {@link PrecacheController#createHandlerBoundToURL} on the default
* {@link PrecacheController} instance.
*
* If you are creating your own {@link PrecacheController}, then call the
* {@link PrecacheController#createHandlerBoundToURL} on that instance,
* instead of using this function.
*
* @param {string} url The precached URL which will be used to lookup the
* `Response`.
* @param {boolean} [fallbackToNetwork=true] Whether to attempt to get the
* response from the network if there's a precache miss.
* @return {workbox-routing~handlerCallback}
*
* @memberof workbox-precaching
*/
function createHandlerBoundToURL(url) {
	return getOrCreatePrecacheController().createHandlerBoundToURL(url);
}
// node_modules/workbox-precaching/precache.js
/**
* Adds items to the precache list, removing any duplicates and
* stores the files in the
* {@link workbox-core.cacheNames|"precache cache"} when the service
* worker installs.
*
* This method can be called multiple times.
*
* Please note: This method **will not** serve any of the cached files for you.
* It only precaches files. To respond to a network request you call
* {@link workbox-precaching.addRoute}.
*
* If you have a single array of files to precache, you can just call
* {@link workbox-precaching.precacheAndRoute}.
*
* @param {Array<Object|string>} [entries=[]] Array of entries to precache.
*
* @memberof workbox-precaching
*/
function precache(entries) {
	getOrCreatePrecacheController().precache(entries);
}
// node_modules/workbox-precaching/precacheAndRoute.js
/**
* This method will add entries to the precache list and add a route to
* respond to fetch events.
*
* This is a convenience method that will call
* {@link workbox-precaching.precache} and
* {@link workbox-precaching.addRoute} in a single call.
*
* @param {Array<Object|string>} entries Array of entries to precache.
* @param {Object} [options] See the
* {@link workbox-precaching.PrecacheRoute} options.
*
* @memberof workbox-precaching
*/
function precacheAndRoute(entries, options) {
	precache(entries);
	addRoute(options);
}
// node_modules/workbox-precaching/_types.js
/**
* @typedef {Object} InstallResult
* @property {Array<string>} updatedURLs List of URLs that were updated during
* installation.
* @property {Array<string>} notUpdatedURLs List of URLs that were already up to
* date.
*
* @memberof workbox-precaching
*/
/**
* @typedef {Object} CleanupResult
* @property {Array<string>} deletedCacheRequests List of URLs that were deleted
* while cleaning up the cache.
*
* @memberof workbox-precaching
*/
/**
* @typedef {Object} PrecacheEntry
* @property {string} url URL to precache.
* @property {string} [revision] Revision information for the URL.
* @property {string} [integrity] Integrity metadata that will be used when
* making the network request for the URL.
*
* @memberof workbox-precaching
*/
/**
* The "urlManipulation" callback can be used to determine if there are any
* additional permutations of a URL that should be used to check against
* the available precached files.
*
* For example, Workbox supports checking for '/index.html' when the URL
* '/' is provided. This callback allows additional, custom checks.
*
* @callback ~urlManipulation
* @param {Object} context
* @param {URL} context.url The request's URL.
* @return {Array<URL>} To add additional urls to test, return an Array of
* URLs. Please note that these **should not be strings**, but URL objects.
*
* @memberof workbox-precaching
*/
// node_modules/workbox-routing/NavigationRoute.js
/**
* NavigationRoute makes it easy to create a
* {@link workbox-routing.Route} that matches for browser
* [navigation requests]{@link https://developers.google.com/web/fundamentals/primers/service-workers/high-performance-loading#first_what_are_navigation_requests}.
*
* It will only match incoming Requests whose
* {@link https://fetch.spec.whatwg.org/#concept-request-mode|mode}
* is set to `navigate`.
*
* You can optionally only apply this route to a subset of navigation requests
* by using one or both of the `denylist` and `allowlist` parameters.
*
* @memberof workbox-routing
* @extends workbox-routing.Route
*/
var NavigationRoute = class extends Route {
	/**
	* If both `denylist` and `allowlist` are provided, the `denylist` will
	* take precedence and the request will not match this route.
	*
	* The regular expressions in `allowlist` and `denylist`
	* are matched against the concatenated
	* [`pathname`]{@link https://developer.mozilla.org/en-US/docs/Web/API/HTMLHyperlinkElementUtils/pathname}
	* and [`search`]{@link https://developer.mozilla.org/en-US/docs/Web/API/HTMLHyperlinkElementUtils/search}
	* portions of the requested URL.
	*
	* *Note*: These RegExps may be evaluated against every destination URL during
	* a navigation. Avoid using
	* [complex RegExps](https://github.com/GoogleChrome/workbox/issues/3077),
	* or else your users may see delays when navigating your site.
	*
	* @param {workbox-routing~handlerCallback} handler A callback
	* function that returns a Promise resulting in a Response.
	* @param {Object} options
	* @param {Array<RegExp>} [options.denylist] If any of these patterns match,
	* the route will not handle the request (even if a allowlist RegExp matches).
	* @param {Array<RegExp>} [options.allowlist=[/./]] If any of these patterns
	* match the URL's pathname and search parameter, the route will handle the
	* request (assuming the denylist doesn't match).
	*/
	constructor(handler, { allowlist = [/./], denylist = [] } = {}) {
		super((options) => this._match(options), handler);
		this._allowlist = allowlist;
		this._denylist = denylist;
	}
	/**
	* Routes match handler.
	*
	* @param {Object} options
	* @param {URL} options.url
	* @param {Request} options.request
	* @return {boolean}
	*
	* @private
	*/
	_match({ url, request }) {
		if (request && request.mode !== "navigate") return false;
		const pathnameAndSearch = url.pathname + url.search;
		for (const regExp of this._denylist) if (regExp.test(pathnameAndSearch)) return false;
		if (this._allowlist.some((regExp) => regExp.test(pathnameAndSearch))) return true;
		return false;
	}
};
// node_modules/workbox-strategies/CacheFirst.js
/**
* An implementation of a [cache-first](https://developer.chrome.com/docs/workbox/caching-strategies-overview/#cache-first-falling-back-to-network)
* request strategy.
*
* A cache first strategy is useful for assets that have been revisioned,
* such as URLs like `/styles/example.a8f5f1.css`, since they
* can be cached for long periods of time.
*
* If the network request fails, and there is no cache match, this will throw
* a `WorkboxError` exception.
*
* @extends workbox-strategies.Strategy
* @memberof workbox-strategies
*/
var CacheFirst = class extends Strategy {
	/**
	* @private
	* @param {Request|string} request A request to run this strategy for.
	* @param {workbox-strategies.StrategyHandler} handler The event that
	*     triggered the request.
	* @return {Promise<Response>}
	*/
	async _handle(request, handler) {
		let response = await handler.cacheMatch(request);
		let error = void 0;
		if (!response) try {
			response = await handler.fetchAndCachePut(request);
		} catch (err) {
			if (err instanceof Error) error = err;
		}
		if (!response) throw new WorkboxError("no-response", {
			url: request.url,
			error
		});
		return response;
	}
};
// node_modules/workbox-strategies/plugins/cacheOkAndOpaquePlugin.js
var cacheOkAndOpaquePlugin = { 
/**
* Returns a valid response (to allow caching) if the status is 200 (OK) or
* 0 (opaque).
*
* @param {Object} options
* @param {Response} options.response
* @return {Response|null}
*
* @private
*/
cacheWillUpdate: async ({ response }) => {
	if (response.status === 200 || response.status === 0) return response;
	return null;
} };
// node_modules/workbox-strategies/NetworkFirst.js
/**
* An implementation of a
* [network first](https://developer.chrome.com/docs/workbox/caching-strategies-overview/#network-first-falling-back-to-cache)
* request strategy.
*
* By default, this strategy will cache responses with a 200 status code as
* well as [opaque responses](https://developer.chrome.com/docs/workbox/caching-resources-during-runtime/#opaque-responses).
* Opaque responses are are cross-origin requests where the response doesn't
* support [CORS](https://enable-cors.org/).
*
* If the network request fails, and there is no cache match, this will throw
* a `WorkboxError` exception.
*
* @extends workbox-strategies.Strategy
* @memberof workbox-strategies
*/
var NetworkFirst = class extends Strategy {
	/**
	* @param {Object} [options]
	* @param {string} [options.cacheName] Cache name to store and retrieve
	* requests. Defaults to cache names provided by
	* {@link workbox-core.cacheNames}.
	* @param {Array<Object>} [options.plugins] [Plugins]{@link https://developers.google.com/web/tools/workbox/guides/using-plugins}
	* to use in conjunction with this caching strategy.
	* @param {Object} [options.fetchOptions] Values passed along to the
	* [`init`](https://developer.mozilla.org/en-US/docs/Web/API/WindowOrWorkerGlobalScope/fetch#Parameters)
	* of [non-navigation](https://github.com/GoogleChrome/workbox/issues/1796)
	* `fetch()` requests made by this strategy.
	* @param {Object} [options.matchOptions] [`CacheQueryOptions`](https://w3c.github.io/ServiceWorker/#dictdef-cachequeryoptions)
	* @param {number} [options.networkTimeoutSeconds] If set, any network requests
	* that fail to respond within the timeout will fallback to the cache.
	*
	* This option can be used to combat
	* "[lie-fi]{@link https://developers.google.com/web/fundamentals/performance/poor-connectivity/#lie-fi}"
	* scenarios.
	*/
	constructor(options = {}) {
		super(options);
		if (!this.plugins.some((p) => "cacheWillUpdate" in p)) this.plugins.unshift(cacheOkAndOpaquePlugin);
		this._networkTimeoutSeconds = options.networkTimeoutSeconds || 0;
	}
	/**
	* @private
	* @param {Request|string} request A request to run this strategy for.
	* @param {workbox-strategies.StrategyHandler} handler The event that
	*     triggered the request.
	* @return {Promise<Response>}
	*/
	async _handle(request, handler) {
		const logs = [];
		const promises = [];
		let timeoutId;
		if (this._networkTimeoutSeconds) {
			const { id, promise } = this._getTimeoutPromise({
				request,
				logs,
				handler
			});
			timeoutId = id;
			promises.push(promise);
		}
		const networkPromise = this._getNetworkPromise({
			timeoutId,
			request,
			logs,
			handler
		});
		promises.push(networkPromise);
		const response = await handler.waitUntil((async () => {
			return await handler.waitUntil(Promise.race(promises)) || await networkPromise;
		})());
		if (!response) throw new WorkboxError("no-response", { url: request.url });
		return response;
	}
	/**
	* @param {Object} options
	* @param {Request} options.request
	* @param {Array} options.logs A reference to the logs array
	* @param {Event} options.event
	* @return {Promise<Response>}
	*
	* @private
	*/
	_getTimeoutPromise({ request, logs, handler }) {
		let timeoutId;
		return {
			promise: new Promise((resolve) => {
				const onNetworkTimeout = async () => {
					resolve(await handler.cacheMatch(request));
				};
				timeoutId = setTimeout(onNetworkTimeout, this._networkTimeoutSeconds * 1e3);
			}),
			id: timeoutId
		};
	}
	/**
	* @param {Object} options
	* @param {number|undefined} options.timeoutId
	* @param {Request} options.request
	* @param {Array} options.logs A reference to the logs Array.
	* @param {Event} options.event
	* @return {Promise<Response>}
	*
	* @private
	*/
	async _getNetworkPromise({ timeoutId, request, logs, handler }) {
		let error;
		let response;
		try {
			response = await handler.fetchAndCachePut(request);
		} catch (fetchError) {
			if (fetchError instanceof Error) error = fetchError;
		}
		if (timeoutId) clearTimeout(timeoutId);
		if (error || !response) response = await handler.cacheMatch(request);
		return response;
	}
};
// node_modules/workbox-strategies/NetworkOnly.js
/**
* An implementation of a
* [network-only](https://developer.chrome.com/docs/workbox/caching-strategies-overview/#network-only)
* request strategy.
*
* This class is useful if you want to take advantage of any
* [Workbox plugins](https://developer.chrome.com/docs/workbox/using-plugins/).
*
* If the network request fails, this will throw a `WorkboxError` exception.
*
* @extends workbox-strategies.Strategy
* @memberof workbox-strategies
*/
var NetworkOnly = class extends Strategy {
	/**
	* @param {Object} [options]
	* @param {Array<Object>} [options.plugins] [Plugins]{@link https://developers.google.com/web/tools/workbox/guides/using-plugins}
	* to use in conjunction with this caching strategy.
	* @param {Object} [options.fetchOptions] Values passed along to the
	* [`init`](https://developer.mozilla.org/en-US/docs/Web/API/WindowOrWorkerGlobalScope/fetch#Parameters)
	* of [non-navigation](https://github.com/GoogleChrome/workbox/issues/1796)
	* `fetch()` requests made by this strategy.
	* @param {number} [options.networkTimeoutSeconds] If set, any network requests
	* that fail to respond within the timeout will result in a network error.
	*/
	constructor(options = {}) {
		super(options);
		this._networkTimeoutSeconds = options.networkTimeoutSeconds || 0;
	}
	/**
	* @private
	* @param {Request|string} request A request to run this strategy for.
	* @param {workbox-strategies.StrategyHandler} handler The event that
	*     triggered the request.
	* @return {Promise<Response>}
	*/
	async _handle(request, handler) {
		let error = void 0;
		let response;
		try {
			const promises = [handler.fetch(request)];
			if (this._networkTimeoutSeconds) {
				const timeoutPromise = timeout(this._networkTimeoutSeconds * 1e3);
				promises.push(timeoutPromise);
			}
			response = await Promise.race(promises);
			if (!response) throw new Error(`Timed out the network response after ${this._networkTimeoutSeconds} seconds.`);
		} catch (err) {
			if (err instanceof Error) error = err;
		}
		if (!response) throw new WorkboxError("no-response", {
			url: request.url,
			error
		});
		return response;
	}
};
// node_modules/@firebase/util/dist/postinstall.mjs
/**
* @license
* Copyright 2025 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var getDefaultsFromPostinstall = () => void 0;
// node_modules/@firebase/util/dist/index.esm.js
/**
* @license
* Copyright 2017 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2017 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2017 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var stringToByteArray$1 = function(str) {
	const out = [];
	let p = 0;
	for (let i = 0; i < str.length; i++) {
		let c = str.charCodeAt(i);
		if (c < 128) out[p++] = c;
		else if (c < 2048) {
			out[p++] = c >> 6 | 192;
			out[p++] = c & 63 | 128;
		} else if ((c & 64512) === 55296 && i + 1 < str.length && (str.charCodeAt(i + 1) & 64512) === 56320) {
			c = 65536 + ((c & 1023) << 10) + (str.charCodeAt(++i) & 1023);
			out[p++] = c >> 18 | 240;
			out[p++] = c >> 12 & 63 | 128;
			out[p++] = c >> 6 & 63 | 128;
			out[p++] = c & 63 | 128;
		} else {
			out[p++] = c >> 12 | 224;
			out[p++] = c >> 6 & 63 | 128;
			out[p++] = c & 63 | 128;
		}
	}
	return out;
};
/**
* Turns an array of numbers into the string given by the concatenation of the
* characters to which the numbers correspond.
* @param bytes Array of numbers representing characters.
* @return Stringification of the array.
*/
var byteArrayToString = function(bytes) {
	const out = [];
	let pos = 0, c = 0;
	while (pos < bytes.length) {
		const c1 = bytes[pos++];
		if (c1 < 128) out[c++] = String.fromCharCode(c1);
		else if (c1 > 191 && c1 < 224) {
			const c2 = bytes[pos++];
			out[c++] = String.fromCharCode((c1 & 31) << 6 | c2 & 63);
		} else if (c1 > 239 && c1 < 365) {
			const c2 = bytes[pos++];
			const c3 = bytes[pos++];
			const c4 = bytes[pos++];
			const u = ((c1 & 7) << 18 | (c2 & 63) << 12 | (c3 & 63) << 6 | c4 & 63) - 65536;
			out[c++] = String.fromCharCode(55296 + (u >> 10));
			out[c++] = String.fromCharCode(56320 + (u & 1023));
		} else {
			const c2 = bytes[pos++];
			const c3 = bytes[pos++];
			out[c++] = String.fromCharCode((c1 & 15) << 12 | (c2 & 63) << 6 | c3 & 63);
		}
	}
	return out.join("");
};
var base64 = {
	/**
	* Maps bytes to characters.
	*/
	byteToCharMap_: null,
	/**
	* Maps characters to bytes.
	*/
	charToByteMap_: null,
	/**
	* Maps bytes to websafe characters.
	* @private
	*/
	byteToCharMapWebSafe_: null,
	/**
	* Maps websafe characters to bytes.
	* @private
	*/
	charToByteMapWebSafe_: null,
	/**
	* Our default alphabet, shared between
	* ENCODED_VALS and ENCODED_VALS_WEBSAFE
	*/
	ENCODED_VALS_BASE: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",
	/**
	* Our default alphabet. Value 64 (=) is special; it means "nothing."
	*/
	get ENCODED_VALS() {
		return this.ENCODED_VALS_BASE + "+/=";
	},
	/**
	* Our websafe alphabet.
	*/
	get ENCODED_VALS_WEBSAFE() {
		return this.ENCODED_VALS_BASE + "-_.";
	},
	/**
	* Whether this browser supports the atob and btoa functions. This extension
	* started at Mozilla but is now implemented by many browsers. We use the
	* ASSUME_* variables to avoid pulling in the full useragent detection library
	* but still allowing the standard per-browser compilations.
	*
	*/
	HAS_NATIVE_SUPPORT: typeof atob === "function",
	/**
	* Base64-encode an array of bytes.
	*
	* @param input An array of bytes (numbers with
	*     value in [0, 255]) to encode.
	* @param webSafe Boolean indicating we should use the
	*     alternative alphabet.
	* @return The base64 encoded string.
	*/
	encodeByteArray(input, webSafe) {
		if (!Array.isArray(input)) throw Error("encodeByteArray takes an array as a parameter");
		this.init_();
		const byteToCharMap = webSafe ? this.byteToCharMapWebSafe_ : this.byteToCharMap_;
		const output = [];
		for (let i = 0; i < input.length; i += 3) {
			const byte1 = input[i];
			const haveByte2 = i + 1 < input.length;
			const byte2 = haveByte2 ? input[i + 1] : 0;
			const haveByte3 = i + 2 < input.length;
			const byte3 = haveByte3 ? input[i + 2] : 0;
			const outByte1 = byte1 >> 2;
			const outByte2 = (byte1 & 3) << 4 | byte2 >> 4;
			let outByte3 = (byte2 & 15) << 2 | byte3 >> 6;
			let outByte4 = byte3 & 63;
			if (!haveByte3) {
				outByte4 = 64;
				if (!haveByte2) outByte3 = 64;
			}
			output.push(byteToCharMap[outByte1], byteToCharMap[outByte2], byteToCharMap[outByte3], byteToCharMap[outByte4]);
		}
		return output.join("");
	},
	/**
	* Base64-encode a string.
	*
	* @param input A string to encode.
	* @param webSafe If true, we should use the
	*     alternative alphabet.
	* @return The base64 encoded string.
	*/
	encodeString(input, webSafe) {
		if (this.HAS_NATIVE_SUPPORT && !webSafe) return btoa(input);
		return this.encodeByteArray(stringToByteArray$1(input), webSafe);
	},
	/**
	* Base64-decode a string.
	*
	* @param input to decode.
	* @param webSafe True if we should use the
	*     alternative alphabet.
	* @return string representing the decoded value.
	*/
	decodeString(input, webSafe) {
		if (this.HAS_NATIVE_SUPPORT && !webSafe) return atob(input);
		return byteArrayToString(this.decodeStringToByteArray(input, webSafe));
	},
	/**
	* Base64-decode a string.
	*
	* In base-64 decoding, groups of four characters are converted into three
	* bytes.  If the encoder did not apply padding, the input length may not
	* be a multiple of 4.
	*
	* In this case, the last group will have fewer than 4 characters, and
	* padding will be inferred.  If the group has one or two characters, it decodes
	* to one byte.  If the group has three characters, it decodes to two bytes.
	*
	* @param input Input to decode.
	* @param webSafe True if we should use the web-safe alphabet.
	* @return bytes representing the decoded value.
	*/
	decodeStringToByteArray(input, webSafe) {
		this.init_();
		const charToByteMap = webSafe ? this.charToByteMapWebSafe_ : this.charToByteMap_;
		const output = [];
		for (let i = 0; i < input.length;) {
			const byte1 = charToByteMap[input.charAt(i++)];
			const byte2 = i < input.length ? charToByteMap[input.charAt(i)] : 0;
			++i;
			const byte3 = i < input.length ? charToByteMap[input.charAt(i)] : 64;
			++i;
			const byte4 = i < input.length ? charToByteMap[input.charAt(i)] : 64;
			++i;
			if (byte1 == null || byte2 == null || byte3 == null || byte4 == null) throw new DecodeBase64StringError();
			const outByte1 = byte1 << 2 | byte2 >> 4;
			output.push(outByte1);
			if (byte3 !== 64) {
				const outByte2 = byte2 << 4 & 240 | byte3 >> 2;
				output.push(outByte2);
				if (byte4 !== 64) {
					const outByte3 = byte3 << 6 & 192 | byte4;
					output.push(outByte3);
				}
			}
		}
		return output;
	},
	/**
	* Lazy static initialization function. Called before
	* accessing any of the static map variables.
	* @private
	*/
	init_() {
		if (!this.byteToCharMap_) {
			this.byteToCharMap_ = {};
			this.charToByteMap_ = {};
			this.byteToCharMapWebSafe_ = {};
			this.charToByteMapWebSafe_ = {};
			for (let i = 0; i < this.ENCODED_VALS.length; i++) {
				this.byteToCharMap_[i] = this.ENCODED_VALS.charAt(i);
				this.charToByteMap_[this.byteToCharMap_[i]] = i;
				this.byteToCharMapWebSafe_[i] = this.ENCODED_VALS_WEBSAFE.charAt(i);
				this.charToByteMapWebSafe_[this.byteToCharMapWebSafe_[i]] = i;
				if (i >= this.ENCODED_VALS_BASE.length) {
					this.charToByteMap_[this.ENCODED_VALS_WEBSAFE.charAt(i)] = i;
					this.charToByteMapWebSafe_[this.ENCODED_VALS.charAt(i)] = i;
				}
			}
		}
	}
};
/**
* An error encountered while decoding base64 string.
*/
var DecodeBase64StringError = class extends Error {
	constructor() {
		super(...arguments);
		this.name = "DecodeBase64StringError";
	}
};
/**
* URL-safe base64 encoding
*/
var base64Encode = function(str) {
	const utf8Bytes = stringToByteArray$1(str);
	return base64.encodeByteArray(utf8Bytes, true);
};
/**
* URL-safe base64 encoding (without "." padding in the end).
* e.g. Used in JSON Web Token (JWT) parts.
*/
var base64urlEncodeWithoutPadding = function(str) {
	return base64Encode(str).replace(/\./g, "");
};
/**
* URL-safe base64 decoding
*
* NOTE: DO NOT use the global atob() function - it does NOT support the
* base64Url variant encoding.
*
* @param str To be decoded
* @return Decoded result, if possible
*/
var base64Decode = function(str) {
	try {
		return base64.decodeString(str, true);
	} catch (e) {
		console.error("base64Decode failed: ", e);
	}
	return null;
};
/**
* @license
* Copyright 2017 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2022 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* Polyfill for `globalThis` object.
* @returns the `globalThis` object for the given environment.
* @public
*/
function getGlobal() {
	if (typeof self !== "undefined") return self;
	if (typeof window !== "undefined") return window;
	if (typeof global !== "undefined") return global;
	throw new Error("Unable to locate global object.");
}
/**
* @license
* Copyright 2022 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var getDefaultsFromGlobal = () => getGlobal().__FIREBASE_DEFAULTS__;
/**
* Attempt to read defaults from a JSON string provided to
* process(.)env(.)__FIREBASE_DEFAULTS__ or a JSON file whose path is in
* process(.)env(.)__FIREBASE_DEFAULTS_PATH__
* The dots are in parens because certain compilers (Vite?) cannot
* handle seeing that variable in comments.
* See https://github.com/firebase/firebase-js-sdk/issues/6838
*/
var getDefaultsFromEnvVariable = () => {
	if (typeof process === "undefined" || false) return;
	const defaultsJsonString = {}.__FIREBASE_DEFAULTS__;
	if (defaultsJsonString) return JSON.parse(defaultsJsonString);
};
var getDefaultsFromCookie = () => {
	if (typeof document === "undefined") return;
	let match;
	try {
		match = document.cookie.match(/__FIREBASE_DEFAULTS__=([^;]+)/);
	} catch (e) {
		return;
	}
	const decoded = match && base64Decode(match[1]);
	return decoded && JSON.parse(decoded);
};
/**
* Get the __FIREBASE_DEFAULTS__ object. It checks in order:
* (1) if such an object exists as a property of `globalThis`
* (2) if such an object was provided on a shell environment variable
* (3) if such an object exists in a cookie
* @public
*/
var getDefaults = () => {
	try {
		return getDefaultsFromPostinstall() || getDefaultsFromGlobal() || getDefaultsFromEnvVariable() || getDefaultsFromCookie();
	} catch (e) {
		/**
		* Catch-all for being unable to get __FIREBASE_DEFAULTS__ due
		* to any environment case we have not accounted for. Log to
		* info instead of swallowing so we can find these unknown cases
		* and add paths for them if needed.
		*/
		console.info(`Unable to get __FIREBASE_DEFAULTS__ due to: ${e}`);
		return;
	}
};
/**
* Returns Firebase app config stored in the __FIREBASE_DEFAULTS__ object.
* @public
*/
var getDefaultAppConfig = () => getDefaults()?.config;
/**
* @license
* Copyright 2017 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var Deferred = class {
	constructor() {
		this.reject = () => {};
		this.resolve = () => {};
		this.promise = new Promise((resolve, reject) => {
			this.resolve = resolve;
			this.reject = reject;
		});
	}
	/**
	* Our API internals are not promisified and cannot because our callback APIs have subtle expectations around
	* invoking promises inline, which Promises are forbidden to do. This method accepts an optional node-style callback
	* and returns a node-style callback which will resolve or reject the Deferred's promise.
	*/
	wrapCallback(callback) {
		return (error, value) => {
			if (error) this.reject(error);
			else this.resolve(value);
			if (typeof callback === "function") {
				this.promise.catch(() => {});
				if (callback.length === 1) callback(error);
				else callback(error, value);
			}
		};
	}
};
/**
* @license
* Copyright 2021 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2017 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* This method checks if indexedDB is supported by current browser/service worker context
* @return true if indexedDB is supported by current browser/service worker context
*/
function isIndexedDBAvailable() {
	try {
		return typeof indexedDB === "object";
	} catch (e) {
		return false;
	}
}
/**
* This method validates browser/sw context for indexedDB by opening a dummy indexedDB database and reject
* if errors occur during the database open operation.
*
* @throws exception if current browser/sw context can't run idb.open (ex: Safari iframe, Firefox
* private browsing)
*/
function validateIndexedDBOpenable() {
	return new Promise((resolve, reject) => {
		try {
			let preExist = true;
			const DB_CHECK_NAME = "validate-browser-context-for-indexeddb-analytics-module";
			const request = self.indexedDB.open(DB_CHECK_NAME);
			request.onsuccess = () => {
				request.result.close();
				if (!preExist) self.indexedDB.deleteDatabase(DB_CHECK_NAME);
				resolve(true);
			};
			request.onupgradeneeded = () => {
				preExist = false;
			};
			request.onerror = () => {
				reject(request.error?.message || "");
			};
		} catch (error) {
			reject(error);
		}
	});
}
/**
* @license
* Copyright 2017 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @fileoverview Standardized Firebase Error.
*
* Usage:
*
*   // TypeScript string literals for type-safe codes
*   type Err =
*     'unknown' |
*     'object-not-found'
*     ;
*
*   // Closure enum for type-safe error codes
*   // at-enum {string}
*   var Err = {
*     UNKNOWN: 'unknown',
*     OBJECT_NOT_FOUND: 'object-not-found',
*   }
*
*   let errors: Map<Err, string> = {
*     'generic-error': "Unknown error",
*     'file-not-found': "Could not find file: {$file}",
*   };
*
*   // Type-safe function - must pass a valid error code as param.
*   let error = new ErrorFactory<Err>('service', 'Service', errors);
*
*   ...
*   throw error.create(Err.GENERIC);
*   ...
*   throw error.create(Err.FILE_NOT_FOUND, {'file': fileName});
*   ...
*   // Service: Could not file file: foo.txt (service/file-not-found).
*
*   catch (e) {
*     assert(e.message === "Could not find file: foo.txt.");
*     if ((e as FirebaseError)?.code === 'service/file-not-found') {
*       console.log("Could not read file: " + e['file']);
*     }
*   }
*/
var ERROR_NAME = "FirebaseError";
var FirebaseError = class FirebaseError extends Error {
	constructor(code, message, customData) {
		super(message);
		this.code = code;
		this.customData = customData;
		/** The custom name for all FirebaseErrors. */
		this.name = ERROR_NAME;
		Object.setPrototypeOf(this, FirebaseError.prototype);
		if (Error.captureStackTrace) Error.captureStackTrace(this, ErrorFactory.prototype.create);
	}
};
var ErrorFactory = class {
	constructor(service, serviceName, errors) {
		this.service = service;
		this.serviceName = serviceName;
		this.errors = errors;
	}
	create(code, ...data) {
		const customData = data[0] || {};
		const fullCode = `${this.service}/${code}`;
		const template = this.errors[code];
		const message = template ? replaceTemplate(template, customData) : "Error";
		return new FirebaseError(fullCode, `${this.serviceName}: ${message} (${fullCode}).`, customData);
	}
};
function replaceTemplate(template, data) {
	try {
		let ptr = 0;
		let result = "";
		while (ptr < template.length) {
			const start = template.indexOf("{$", ptr);
			if (start === -1) {
				result += template.substring(ptr);
				break;
			}
			const end = template.indexOf("}", start + 2);
			if (end === -1) {
				result += template.substring(ptr);
				break;
			}
			const key = template.substring(start + 2, end);
			const value = data[key];
			result += template.substring(ptr, start) + (value != null ? String(value) : `<${key}?>`);
			ptr = end + 1;
		}
		return result;
	} catch (e) {
		return template;
	}
}
/**
* @license
* Copyright 2017 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2017 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2017 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* Deep equal two objects. Support Arrays and Objects.
*/
function deepEqual(a, b) {
	if (a === b) return true;
	const aKeys = Object.keys(a);
	const bKeys = Object.keys(b);
	for (const k of aKeys) {
		if (!bKeys.includes(k)) return false;
		const aProp = a[k];
		const bProp = b[k];
		if (isObject(aProp) && isObject(bProp)) {
			if (!deepEqual(aProp, bProp)) return false;
		} else if (aProp !== bProp) return false;
	}
	for (const k of bKeys) if (!aKeys.includes(k)) return false;
	return true;
}
function isObject(thing) {
	return thing !== null && typeof thing === "object";
}
/**
* @license
* Copyright 2022 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2017 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2017 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2017 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2017 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2020 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2021 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
function getModularInstance(service) {
	if (service && service._delegate) return service._delegate;
	else return service;
}
/**
* @license
* Copyright 2025 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2025 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
// node_modules/@firebase/component/dist/esm/index.esm.js
/**
* Component for service name T, e.g. `auth`, `auth-internal`
*/
var Component = class {
	/**
	*
	* @param name The public service name, e.g. app, auth, firestore, database
	* @param instanceFactory Service factory responsible for creating the public interface
	* @param type whether the service provided by the component is public or private
	*/
	constructor(name, instanceFactory, type) {
		this.name = name;
		this.instanceFactory = instanceFactory;
		this.type = type;
		this.multipleInstances = false;
		/**
		* Properties to be added to the service namespace
		*/
		this.serviceProps = {};
		this.instantiationMode = "LAZY";
		this.onInstanceCreated = null;
	}
	setInstantiationMode(mode) {
		this.instantiationMode = mode;
		return this;
	}
	setMultipleInstances(multipleInstances) {
		this.multipleInstances = multipleInstances;
		return this;
	}
	setServiceProps(props) {
		this.serviceProps = props;
		return this;
	}
	setInstanceCreatedCallback(callback) {
		this.onInstanceCreated = callback;
		return this;
	}
};
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var DEFAULT_ENTRY_NAME$1 = "[DEFAULT]";
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* Provider for instance for service name T, e.g. 'auth', 'auth-internal'
* NameServiceMapping[T] is an alias for the type of the instance
*/
var Provider = class {
	constructor(name, container) {
		this.name = name;
		this.container = container;
		this.component = null;
		this.instances = /* @__PURE__ */ new Map();
		this.instancesDeferred = /* @__PURE__ */ new Map();
		this.instancesOptions = /* @__PURE__ */ new Map();
		this.onInitCallbacks = /* @__PURE__ */ new Map();
	}
	/**
	* @param identifier A provider can provide multiple instances of a service
	* if this.component.multipleInstances is true.
	*/
	get(identifier) {
		const normalizedIdentifier = this.normalizeInstanceIdentifier(identifier);
		if (!this.instancesDeferred.has(normalizedIdentifier)) {
			const deferred = new Deferred();
			this.instancesDeferred.set(normalizedIdentifier, deferred);
			if (this.isInitialized(normalizedIdentifier) || this.shouldAutoInitialize()) try {
				const instance = this.getOrInitializeService({ instanceIdentifier: normalizedIdentifier });
				if (instance) deferred.resolve(instance);
			} catch (e) {}
		}
		return this.instancesDeferred.get(normalizedIdentifier).promise;
	}
	getImmediate(options) {
		const normalizedIdentifier = this.normalizeInstanceIdentifier(options?.identifier);
		const optional = options?.optional ?? false;
		if (this.isInitialized(normalizedIdentifier) || this.shouldAutoInitialize()) try {
			return this.getOrInitializeService({ instanceIdentifier: normalizedIdentifier });
		} catch (e) {
			if (optional) return null;
			else throw e;
		}
		else if (optional) return null;
		else throw Error(`Service ${this.name} is not available`);
	}
	getComponent() {
		return this.component;
	}
	setComponent(component) {
		if (component.name !== this.name) throw Error(`Mismatching Component ${component.name} for Provider ${this.name}.`);
		if (this.component) throw Error(`Component for ${this.name} has already been provided`);
		this.component = component;
		if (!this.shouldAutoInitialize()) return;
		if (isComponentEager(component)) try {
			this.getOrInitializeService({ instanceIdentifier: DEFAULT_ENTRY_NAME$1 });
		} catch (e) {}
		for (const [instanceIdentifier, instanceDeferred] of this.instancesDeferred.entries()) {
			const normalizedIdentifier = this.normalizeInstanceIdentifier(instanceIdentifier);
			try {
				const instance = this.getOrInitializeService({ instanceIdentifier: normalizedIdentifier });
				instanceDeferred.resolve(instance);
			} catch (e) {}
		}
	}
	clearInstance(identifier = DEFAULT_ENTRY_NAME$1) {
		this.instancesDeferred.delete(identifier);
		this.instancesOptions.delete(identifier);
		this.instances.delete(identifier);
	}
	async delete() {
		const services = Array.from(this.instances.values());
		await Promise.all([...services.filter((service) => "INTERNAL" in service).map((service) => service.INTERNAL.delete()), ...services.filter((service) => "_delete" in service).map((service) => service._delete())]);
	}
	isComponentSet() {
		return this.component != null;
	}
	isInitialized(identifier = DEFAULT_ENTRY_NAME$1) {
		return this.instances.has(identifier);
	}
	getOptions(identifier = DEFAULT_ENTRY_NAME$1) {
		return this.instancesOptions.get(identifier) || {};
	}
	initialize(opts = {}) {
		const { options = {} } = opts;
		const normalizedIdentifier = this.normalizeInstanceIdentifier(opts.instanceIdentifier);
		if (this.isInitialized(normalizedIdentifier)) throw Error(`${this.name}(${normalizedIdentifier}) has already been initialized`);
		if (!this.isComponentSet()) throw Error(`Component ${this.name} has not been registered yet`);
		const instance = this.getOrInitializeService({
			instanceIdentifier: normalizedIdentifier,
			options
		});
		for (const [instanceIdentifier, instanceDeferred] of this.instancesDeferred.entries()) if (normalizedIdentifier === this.normalizeInstanceIdentifier(instanceIdentifier)) instanceDeferred.resolve(instance);
		return instance;
	}
	/**
	*
	* @param callback - a function that will be invoked  after the provider has been initialized by calling provider.initialize().
	* The function is invoked SYNCHRONOUSLY, so it should not execute any longrunning tasks in order to not block the program.
	*
	* @param identifier An optional instance identifier
	* @returns a function to unregister the callback
	*/
	onInit(callback, identifier) {
		const normalizedIdentifier = this.normalizeInstanceIdentifier(identifier);
		const existingCallbacks = this.onInitCallbacks.get(normalizedIdentifier) ?? /* @__PURE__ */ new Set();
		existingCallbacks.add(callback);
		this.onInitCallbacks.set(normalizedIdentifier, existingCallbacks);
		const existingInstance = this.instances.get(normalizedIdentifier);
		if (existingInstance) callback(existingInstance, normalizedIdentifier);
		return () => {
			existingCallbacks.delete(callback);
		};
	}
	/**
	* Invoke onInit callbacks synchronously
	* @param instance the service instance`
	*/
	invokeOnInitCallbacks(instance, identifier) {
		const callbacks = this.onInitCallbacks.get(identifier);
		if (!callbacks) return;
		for (const callback of callbacks) try {
			callback(instance, identifier);
		} catch {}
	}
	getOrInitializeService({ instanceIdentifier, options = {} }) {
		let instance = this.instances.get(instanceIdentifier);
		if (!instance && this.component) {
			instance = this.component.instanceFactory(this.container, {
				instanceIdentifier: normalizeIdentifierForFactory(instanceIdentifier),
				options
			});
			this.instances.set(instanceIdentifier, instance);
			this.instancesOptions.set(instanceIdentifier, options);
			/**
			* Invoke onInit listeners.
			* Note this.component.onInstanceCreated is different, which is used by the component creator,
			* while onInit listeners are registered by consumers of the provider.
			*/
			this.invokeOnInitCallbacks(instance, instanceIdentifier);
			/**
			* Order is important
			* onInstanceCreated() should be called after this.instances.set(instanceIdentifier, instance); which
			* makes `isInitialized()` return true.
			*/
			if (this.component.onInstanceCreated) try {
				this.component.onInstanceCreated(this.container, instanceIdentifier, instance);
			} catch {}
		}
		return instance || null;
	}
	normalizeInstanceIdentifier(identifier = DEFAULT_ENTRY_NAME$1) {
		if (this.component) return this.component.multipleInstances ? identifier : DEFAULT_ENTRY_NAME$1;
		else return identifier;
	}
	shouldAutoInitialize() {
		return !!this.component && this.component.instantiationMode !== "EXPLICIT";
	}
};
function normalizeIdentifierForFactory(identifier) {
	return identifier === DEFAULT_ENTRY_NAME$1 ? void 0 : identifier;
}
function isComponentEager(component) {
	return component.instantiationMode === "EAGER";
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* ComponentContainer that provides Providers for service name T, e.g. `auth`, `auth-internal`
*/
var ComponentContainer = class {
	constructor(name) {
		this.name = name;
		this.providers = /* @__PURE__ */ new Map();
	}
	/**
	*
	* @param component Component being added
	* @param overwrite When a component with the same name has already been registered,
	* if overwrite is true: overwrite the existing component with the new component and create a new
	* provider with the new component. It can be useful in tests where you want to use different mocks
	* for different tests.
	* if overwrite is false: throw an exception
	*/
	addComponent(component) {
		const provider = this.getProvider(component.name);
		if (provider.isComponentSet()) throw new Error(`Component ${component.name} has already been registered with ${this.name}`);
		provider.setComponent(component);
	}
	addOrOverwriteComponent(component) {
		if (this.getProvider(component.name).isComponentSet()) this.providers.delete(component.name);
		this.addComponent(component);
	}
	/**
	* getProvider provides a type safe interface where it can only be called with a field name
	* present in NameServiceMapping interface.
	*
	* Firebase SDKs providing services should extend NameServiceMapping interface to register
	* themselves.
	*/
	getProvider(name) {
		if (this.providers.has(name)) return this.providers.get(name);
		const provider = new Provider(name, this);
		this.providers.set(name, provider);
		return provider;
	}
	getProviders() {
		return Array.from(this.providers.values());
	}
};
// node_modules/@firebase/logger/dist/esm/index.esm.js
/**
* @license
* Copyright 2017 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* A container for all of the Logger instances
*/
var instances = [];
/**
* The JS SDK supports 5 log levels and also allows a user the ability to
* silence the logs altogether.
*
* The order is a follows:
* DEBUG < VERBOSE < INFO < WARN < ERROR
*
* All of the log types above the current log level will be captured (i.e. if
* you set the log level to `INFO`, errors will still be logged, but `DEBUG` and
* `VERBOSE` logs will not)
*/
var LogLevel;
(function(LogLevel) {
	LogLevel[LogLevel["DEBUG"] = 0] = "DEBUG";
	LogLevel[LogLevel["VERBOSE"] = 1] = "VERBOSE";
	LogLevel[LogLevel["INFO"] = 2] = "INFO";
	LogLevel[LogLevel["WARN"] = 3] = "WARN";
	LogLevel[LogLevel["ERROR"] = 4] = "ERROR";
	LogLevel[LogLevel["SILENT"] = 5] = "SILENT";
})(LogLevel || (LogLevel = {}));
var levelStringToEnum = {
	"debug": LogLevel.DEBUG,
	"verbose": LogLevel.VERBOSE,
	"info": LogLevel.INFO,
	"warn": LogLevel.WARN,
	"error": LogLevel.ERROR,
	"silent": LogLevel.SILENT
};
/**
* The default log level
*/
var defaultLogLevel = LogLevel.INFO;
/**
* By default, `console.debug` is not displayed in the developer console (in
* chrome). To avoid forcing users to have to opt-in to these logs twice
* (i.e. once for firebase, and once in the console), we are sending `DEBUG`
* logs to the `console.log` function.
*/
var ConsoleMethod = {
	[LogLevel.DEBUG]: "log",
	[LogLevel.VERBOSE]: "log",
	[LogLevel.INFO]: "info",
	[LogLevel.WARN]: "warn",
	[LogLevel.ERROR]: "error"
};
/**
* The default log handler will forward DEBUG, VERBOSE, INFO, WARN, and ERROR
* messages on to their corresponding console counterparts (if the log method
* is supported by the current log level)
*/
var defaultLogHandler = (instance, logType, ...args) => {
	if (logType < instance.logLevel) return;
	const now = (/* @__PURE__ */ new Date()).toISOString();
	const method = ConsoleMethod[logType];
	if (method) console[method](`[${now}]  ${instance.name}:`, ...args);
	else throw new Error(`Attempted to log a message with an invalid logType (value: ${logType})`);
};
var Logger = class {
	/**
	* Gives you an instance of a Logger to capture messages according to
	* Firebase's logging scheme.
	*
	* @param name The name that the logs will be associated with
	*/
	constructor(name) {
		this.name = name;
		/**
		* The log level of the given Logger instance.
		*/
		this._logLevel = defaultLogLevel;
		/**
		* The main (internal) log handler for the Logger instance.
		* Can be set to a new function in internal package code but not by user.
		*/
		this._logHandler = defaultLogHandler;
		/**
		* The optional, additional, user-defined log handler for the Logger instance.
		*/
		this._userLogHandler = null;
		/**
		* Capture the current instance for later use
		*/
		instances.push(this);
	}
	get logLevel() {
		return this._logLevel;
	}
	set logLevel(val) {
		if (!(val in LogLevel)) throw new TypeError(`Invalid value "${val}" assigned to \`logLevel\``);
		this._logLevel = val;
	}
	setLogLevel(val) {
		this._logLevel = typeof val === "string" ? levelStringToEnum[val] : val;
	}
	get logHandler() {
		return this._logHandler;
	}
	set logHandler(val) {
		if (typeof val !== "function") throw new TypeError("Value assigned to `logHandler` must be a function");
		this._logHandler = val;
	}
	get userLogHandler() {
		return this._userLogHandler;
	}
	set userLogHandler(val) {
		this._userLogHandler = val;
	}
	/**
	* The functions below are all based on the `console` interface
	*/
	debug(...args) {
		this._userLogHandler && this._userLogHandler(this, LogLevel.DEBUG, ...args);
		this._logHandler(this, LogLevel.DEBUG, ...args);
	}
	log(...args) {
		this._userLogHandler && this._userLogHandler(this, LogLevel.VERBOSE, ...args);
		this._logHandler(this, LogLevel.VERBOSE, ...args);
	}
	info(...args) {
		this._userLogHandler && this._userLogHandler(this, LogLevel.INFO, ...args);
		this._logHandler(this, LogLevel.INFO, ...args);
	}
	warn(...args) {
		this._userLogHandler && this._userLogHandler(this, LogLevel.WARN, ...args);
		this._logHandler(this, LogLevel.WARN, ...args);
	}
	error(...args) {
		this._userLogHandler && this._userLogHandler(this, LogLevel.ERROR, ...args);
		this._logHandler(this, LogLevel.ERROR, ...args);
	}
};
// node_modules/@firebase/app/dist/esm/index.esm.js
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var PlatformLoggerServiceImpl = class {
	constructor(container) {
		this.container = container;
	}
	getPlatformInfoString() {
		return this.container.getProviders().map((provider) => {
			if (isVersionServiceProvider(provider)) {
				const service = provider.getImmediate();
				return `${service.library}/${service.version}`;
			} else return null;
		}).filter((logString) => logString).join(" ");
	}
};
/**
*
* @param provider check if this provider provides a VersionService
*
* NOTE: Using Provider<'app-version'> is a hack to indicate that the provider
* provides VersionService. The provider is not necessarily a 'app-version'
* provider.
*/
function isVersionServiceProvider(provider) {
	return provider.getComponent()?.type === "VERSION";
}
var name$r = "@firebase/app";
var version$1$1 = "0.16.6";
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var logger = new Logger("@firebase/app");
var name$q = "@firebase/app-compat";
var name$p = "@firebase/analytics-compat";
var name$o = "@firebase/analytics";
var name$n = "@firebase/app-check-compat";
var name$m = "@firebase/app-check";
var name$l = "@firebase/auth";
var name$k = "@firebase/auth-compat";
var name$j = "@firebase/crashlytics";
var name$i = "@firebase/database";
var name$h = "@firebase/data-connect";
var name$g = "@firebase/database-compat";
var name$f = "@firebase/functions";
var name$e = "@firebase/functions-compat";
var name$d = "@firebase/installations";
var name$c = "@firebase/installations-compat";
var name$b = "@firebase/messaging";
var name$a = "@firebase/messaging-compat";
var name$9 = "@firebase/performance";
var name$8 = "@firebase/performance-compat";
var name$7 = "@firebase/remote-config";
var name$6 = "@firebase/remote-config-compat";
var name$5 = "@firebase/storage";
var name$4 = "@firebase/storage-compat";
var name$3 = "@firebase/firestore";
var name$2 = "@firebase/ai";
var name$1 = "@firebase/firestore-compat";
var name$10 = "firebase";
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* The default app name
*
* @internal
*/
var DEFAULT_ENTRY_NAME = "[DEFAULT]";
var PLATFORM_LOG_STRING = {
	[name$r]: "fire-core",
	[name$q]: "fire-core-compat",
	[name$o]: "fire-analytics",
	[name$p]: "fire-analytics-compat",
	[name$m]: "fire-app-check",
	[name$n]: "fire-app-check-compat",
	[name$l]: "fire-auth",
	[name$k]: "fire-auth-compat",
	[name$j]: "fire-cls",
	[name$i]: "fire-rtdb",
	[name$h]: "fire-data-connect",
	[name$g]: "fire-rtdb-compat",
	[name$f]: "fire-fn",
	[name$e]: "fire-fn-compat",
	[name$d]: "fire-iid",
	[name$c]: "fire-iid-compat",
	[name$b]: "fire-fcm",
	[name$a]: "fire-fcm-compat",
	[name$9]: "fire-perf",
	[name$8]: "fire-perf-compat",
	[name$7]: "fire-rc",
	[name$6]: "fire-rc-compat",
	[name$5]: "fire-gcs",
	[name$4]: "fire-gcs-compat",
	[name$3]: "fire-fst",
	[name$1]: "fire-fst-compat",
	[name$2]: "fire-vertex",
	"fire-js": "fire-js",
	[name$10]: "fire-js-all"
};
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @internal
*/
var _apps = /* @__PURE__ */ new Map();
/**
* @internal
*/
var _serverApps = /* @__PURE__ */ new Map();
/**
* Registered components.
*
* @internal
*/
var _components = /* @__PURE__ */ new Map();
/**
* @param component - the component being added to this app's container
*
* @internal
*/
function _addComponent(app, component) {
	try {
		app.container.addComponent(component);
	} catch (e) {
		logger.debug(`Component ${component.name} failed to register with FirebaseApp ${app.name}`, e);
	}
}
/**
*
* @param component - the component to register
* @returns whether or not the component is registered successfully
*
* @internal
*/
function _registerComponent(component) {
	const componentName = component.name;
	if (_components.has(componentName)) {
		logger.debug(`There were multiple attempts to register component ${componentName}.`);
		return false;
	}
	_components.set(componentName, component);
	for (const app of _apps.values()) _addComponent(app, component);
	for (const serverApp of _serverApps.values()) _addComponent(serverApp, component);
	return true;
}
/**
*
* @param app - FirebaseApp instance
* @param name - service name
*
* @returns the provider for the service with the matching name
*
* @internal
*/
function _getProvider(app, name) {
	const heartbeatController = app.container.getProvider("heartbeat").getImmediate({ optional: true });
	if (heartbeatController) heartbeatController.triggerHeartbeat();
	return app.container.getProvider(name);
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var ERROR_FACTORY$2 = new ErrorFactory("app", "Firebase", {
	["no-app"]: "No Firebase App '{$appName}' has been created - call initializeApp() first",
	["bad-app-name"]: "Illegal App name: '{$appName}'",
	["duplicate-app"]: "Firebase App named '{$appName}' already exists with different {$mismatchedParam}. Existing: '{$oldValue}'. New: '{$newValue}'.",
	["app-deleted"]: "Firebase App named '{$appName}' already deleted",
	["server-app-deleted"]: "Firebase Server App has been deleted",
	["no-options"]: "Need to provide options, when not being deployed to hosting via source.",
	["invalid-app-argument"]: "firebase.{$appName}() takes either no argument or a Firebase App instance.",
	["invalid-log-argument"]: "First argument to `onLog` must be null or a function.",
	["idb-open"]: "Error thrown when opening IndexedDB. Original error: {$originalErrorMessage}.",
	["idb-get"]: "Error thrown when reading from IndexedDB. Original error: {$originalErrorMessage}.",
	["idb-set"]: "Error thrown when writing to IndexedDB. Original error: {$originalErrorMessage}.",
	["idb-delete"]: "Error thrown when deleting from IndexedDB. Original error: {$originalErrorMessage}.",
	["finalization-registry-not-supported"]: "FirebaseServerApp deleteOnDeref field defined but the JS runtime does not support FinalizationRegistry.",
	["invalid-server-app-environment"]: "FirebaseServerApp is not for use in browser environments."
});
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var FirebaseAppImpl = class {
	constructor(options, config, container) {
		this._isDeleted = false;
		this._options = { ...options };
		this._config = { ...config };
		this._name = config.name;
		this._automaticDataCollectionEnabled = config.automaticDataCollectionEnabled;
		this._container = container;
		this.container.addComponent(new Component("app", () => this, "PUBLIC"));
	}
	get automaticDataCollectionEnabled() {
		this.checkDestroyed();
		return this._automaticDataCollectionEnabled;
	}
	set automaticDataCollectionEnabled(val) {
		this.checkDestroyed();
		this._automaticDataCollectionEnabled = val;
	}
	get name() {
		this.checkDestroyed();
		return this._name;
	}
	get options() {
		this.checkDestroyed();
		return this._options;
	}
	get config() {
		this.checkDestroyed();
		return this._config;
	}
	get container() {
		return this._container;
	}
	get isDeleted() {
		return this._isDeleted;
	}
	set isDeleted(val) {
		this._isDeleted = val;
	}
	/**
	* This function will throw an Error if the App has already been deleted -
	* use before performing API actions on the App.
	*/
	checkDestroyed() {
		if (this.isDeleted) throw ERROR_FACTORY$2.create("app-deleted", { appName: this._name });
	}
};
/**
* @license
* Copyright 2023 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
function initializeApp(_options, rawConfig = {}) {
	let options = _options;
	if (typeof rawConfig !== "object") rawConfig = { name: rawConfig };
	const config = {
		name: DEFAULT_ENTRY_NAME,
		automaticDataCollectionEnabled: true,
		...rawConfig
	};
	const name = config.name;
	if (typeof name !== "string" || !name) throw ERROR_FACTORY$2.create("bad-app-name", { appName: String(name) });
	options || (options = getDefaultAppConfig());
	if (!options) throw ERROR_FACTORY$2.create("no-options");
	const existingApp = _apps.get(name);
	if (existingApp) {
		if (!deepEqual(options, existingApp.options)) throw ERROR_FACTORY$2.create("duplicate-app", {
			appName: name,
			mismatchedParam: "options",
			oldValue: JSON.stringify(existingApp.options),
			newValue: JSON.stringify(options)
		});
		else if (!deepEqual(config, existingApp.config)) throw ERROR_FACTORY$2.create("duplicate-app", {
			appName: name,
			mismatchedParam: "config",
			oldValue: JSON.stringify(existingApp.config),
			newValue: JSON.stringify(config)
		});
		else return existingApp;
	}
	const container = new ComponentContainer(name);
	for (const component of _components.values()) container.addComponent(component);
	const newApp = new FirebaseAppImpl(options, config, container);
	_apps.set(name, newApp);
	return newApp;
}
/**
* Retrieves a {@link @firebase/app#FirebaseApp} instance.
*
* When called with no arguments, the default app is returned. When an app name
* is provided, the app corresponding to that name is returned.
*
* An exception is thrown if the app being retrieved has not yet been
* initialized.
*
* @example
* ```javascript
* // Return the default app
* const app = getApp();
* ```
*
* @example
* ```javascript
* // Return a named app
* const otherApp = getApp("otherApp");
* ```
*
* @param name - Optional name of the app to return. If no name is
*   provided, the default is `"[DEFAULT]"`.
*
* @returns The app corresponding to the provided app name.
*   If no app name is provided, the default app is returned.
*
* @public
*/
function getApp(name = DEFAULT_ENTRY_NAME) {
	const app = _apps.get(name);
	if (!app && name === "[DEFAULT]" && getDefaultAppConfig()) return initializeApp();
	if (!app) throw ERROR_FACTORY$2.create("no-app", { appName: name });
	return app;
}
/**
* Registers a library's name and version for platform logging purposes.
* @param library - Name of 1p or 3p library (e.g. firestore, angularfire)
* @param version - Current version of that library.
* @param variant - Bundle variant, e.g., node, rn, etc.
*
* @public
*/
function registerVersion(libraryKeyOrName, version, variant) {
	let library = PLATFORM_LOG_STRING[libraryKeyOrName] ?? libraryKeyOrName;
	if (variant) library += `-${variant}`;
	const libraryMismatch = library.match(/\s|\//);
	const versionMismatch = version.match(/\s|\//);
	if (libraryMismatch || versionMismatch) {
		const warning = [`Unable to register library "${library}" with version "${version}":`];
		if (libraryMismatch) warning.push(`library name "${library}" contains illegal characters (whitespace or "/")`);
		if (libraryMismatch && versionMismatch) warning.push("and");
		if (versionMismatch) warning.push(`version name "${version}" contains illegal characters (whitespace or "/")`);
		logger.warn(warning.join(" "));
		return;
	}
	_registerComponent(new Component(`${library}-version`, () => ({
		library,
		version
	}), "VERSION"));
}
/**
* @license
* Copyright 2021 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var DB_NAME = "firebase-heartbeat-database";
var DB_VERSION = 1;
var STORE_NAME = "firebase-heartbeat-store";
var dbPromise$2 = null;
function getDbPromise$2() {
	if (!dbPromise$2) dbPromise$2 = openDB(DB_NAME, DB_VERSION, { upgrade: (db, oldVersion) => {
		switch (oldVersion) {
			case 0: try {
				db.createObjectStore(STORE_NAME);
			} catch (e) {
				console.warn(e);
			}
		}
	} }).catch((e) => {
		throw ERROR_FACTORY$2.create("idb-open", { originalErrorMessage: e.message });
	});
	return dbPromise$2;
}
async function readHeartbeatsFromIndexedDB(app) {
	try {
		const tx = (await getDbPromise$2()).transaction(STORE_NAME);
		const result = await tx.objectStore(STORE_NAME).get(computeKey(app));
		await tx.done;
		return result;
	} catch (e) {
		if (e instanceof FirebaseError) logger.warn(e.message);
		else {
			const idbGetError = ERROR_FACTORY$2.create("idb-get", { originalErrorMessage: e?.message });
			logger.warn(idbGetError.message);
		}
	}
}
async function writeHeartbeatsToIndexedDB(app, heartbeatObject) {
	try {
		const tx = (await getDbPromise$2()).transaction(STORE_NAME, "readwrite");
		await tx.objectStore(STORE_NAME).put(heartbeatObject, computeKey(app));
		await tx.done;
	} catch (e) {
		if (e instanceof FirebaseError) logger.warn(e.message);
		else {
			const idbGetError = ERROR_FACTORY$2.create("idb-set", { originalErrorMessage: e?.message });
			logger.warn(idbGetError.message);
		}
	}
}
function computeKey(app) {
	return `${app.name}!${app.options.appId}`;
}
/**
* @license
* Copyright 2021 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var MAX_HEADER_BYTES = 1024;
var MAX_NUM_STORED_HEARTBEATS = 30;
var HeartbeatServiceImpl = class {
	constructor(container) {
		this.container = container;
		/**
		* In-memory cache for heartbeats, used by getHeartbeatsHeader() to generate
		* the header string.
		* Stores one record per date. This will be consolidated into the standard
		* format of one record per user agent string before being sent as a header.
		* Populated from indexedDB when the controller is instantiated and should
		* be kept in sync with indexedDB.
		* Leave public for easier testing.
		*/
		this._heartbeatsCache = null;
		const app = this.container.getProvider("app").getImmediate();
		this._storage = new HeartbeatStorageImpl(app);
		this._heartbeatsCachePromise = this._storage.read().then((result) => {
			this._heartbeatsCache = result;
			return result;
		});
	}
	/**
	* Called to report a heartbeat. The function will generate
	* a HeartbeatsByUserAgent object, update heartbeatsCache, and persist it
	* to IndexedDB.
	* Note that we only store one heartbeat per day. So if a heartbeat for today is
	* already logged, subsequent calls to this function in the same day will be ignored.
	*/
	async triggerHeartbeat() {
		try {
			const agent = this.container.getProvider("platform-logger").getImmediate().getPlatformInfoString();
			const date = getUTCDateString();
			if (this._heartbeatsCache?.heartbeats == null) {
				this._heartbeatsCache = await this._heartbeatsCachePromise;
				if (this._heartbeatsCache?.heartbeats == null) return;
			}
			if (this._heartbeatsCache.lastSentHeartbeatDate === date || this._heartbeatsCache.heartbeats.some((singleDateHeartbeat) => singleDateHeartbeat.date === date)) return;
			else {
				this._heartbeatsCache.heartbeats.push({
					date,
					agent
				});
				if (this._heartbeatsCache.heartbeats.length > MAX_NUM_STORED_HEARTBEATS) {
					const earliestHeartbeatIdx = getEarliestHeartbeatIdx(this._heartbeatsCache.heartbeats);
					this._heartbeatsCache.heartbeats.splice(earliestHeartbeatIdx, 1);
				}
			}
			return this._storage.overwrite(this._heartbeatsCache);
		} catch (e) {
			logger.warn(e);
		}
	}
	/**
	* Returns a base64 encoded string which can be attached to the heartbeat-specific header directly.
	* It also clears all heartbeats from memory as well as in IndexedDB.
	*
	* NOTE: Consuming product SDKs should not send the header if this method
	* returns an empty string.
	*/
	async getHeartbeatsHeader() {
		try {
			if (this._heartbeatsCache === null) await this._heartbeatsCachePromise;
			if (this._heartbeatsCache?.heartbeats == null || this._heartbeatsCache.heartbeats.length === 0) return "";
			const date = getUTCDateString();
			const { heartbeatsToSend, unsentEntries } = extractHeartbeatsForHeader(this._heartbeatsCache.heartbeats);
			const headerString = base64urlEncodeWithoutPadding(JSON.stringify({
				version: 2,
				heartbeats: heartbeatsToSend
			}));
			this._heartbeatsCache.lastSentHeartbeatDate = date;
			if (unsentEntries.length > 0) {
				this._heartbeatsCache.heartbeats = unsentEntries;
				await this._storage.overwrite(this._heartbeatsCache);
			} else {
				this._heartbeatsCache.heartbeats = [];
				this._storage.overwrite(this._heartbeatsCache);
			}
			return headerString;
		} catch (e) {
			logger.warn(e);
			return "";
		}
	}
};
function getUTCDateString() {
	return (/* @__PURE__ */ new Date()).toISOString().substring(0, 10);
}
function extractHeartbeatsForHeader(heartbeatsCache, maxSize = MAX_HEADER_BYTES) {
	const heartbeatsToSend = [];
	let unsentEntries = heartbeatsCache.slice();
	for (const singleDateHeartbeat of heartbeatsCache) {
		const heartbeatEntry = heartbeatsToSend.find((hb) => hb.agent === singleDateHeartbeat.agent);
		if (!heartbeatEntry) {
			heartbeatsToSend.push({
				agent: singleDateHeartbeat.agent,
				dates: [singleDateHeartbeat.date]
			});
			if (countBytes(heartbeatsToSend) > maxSize) {
				heartbeatsToSend.pop();
				break;
			}
		} else {
			heartbeatEntry.dates.push(singleDateHeartbeat.date);
			if (countBytes(heartbeatsToSend) > maxSize) {
				heartbeatEntry.dates.pop();
				break;
			}
		}
		unsentEntries = unsentEntries.slice(1);
	}
	return {
		heartbeatsToSend,
		unsentEntries
	};
}
var HeartbeatStorageImpl = class {
	constructor(app) {
		this.app = app;
		this._canUseIndexedDBPromise = this.runIndexedDBEnvironmentCheck();
	}
	async runIndexedDBEnvironmentCheck() {
		if (!isIndexedDBAvailable()) return false;
		else return validateIndexedDBOpenable().then(() => true).catch(() => false);
	}
	/**
	* Read all heartbeats.
	*/
	async read() {
		if (!await this._canUseIndexedDBPromise) return { heartbeats: [] };
		else {
			const idbHeartbeatObject = await readHeartbeatsFromIndexedDB(this.app);
			if (idbHeartbeatObject?.heartbeats) return idbHeartbeatObject;
			else return { heartbeats: [] };
		}
	}
	async overwrite(heartbeatsObject) {
		if (!await this._canUseIndexedDBPromise) return;
		else {
			const existingHeartbeatsObject = await this.read();
			return writeHeartbeatsToIndexedDB(this.app, {
				lastSentHeartbeatDate: heartbeatsObject.lastSentHeartbeatDate ?? existingHeartbeatsObject.lastSentHeartbeatDate,
				heartbeats: heartbeatsObject.heartbeats
			});
		}
	}
	async add(heartbeatsObject) {
		if (!await this._canUseIndexedDBPromise) return;
		else {
			const existingHeartbeatsObject = await this.read();
			return writeHeartbeatsToIndexedDB(this.app, {
				lastSentHeartbeatDate: heartbeatsObject.lastSentHeartbeatDate ?? existingHeartbeatsObject.lastSentHeartbeatDate,
				heartbeats: [...existingHeartbeatsObject.heartbeats, ...heartbeatsObject.heartbeats]
			});
		}
	}
};
/**
* Calculate bytes of a HeartbeatsByUserAgent array after being wrapped
* in a platform logging header JSON object, stringified, and converted
* to base 64.
*/
function countBytes(heartbeatsCache) {
	return base64urlEncodeWithoutPadding(JSON.stringify({
		version: 2,
		heartbeats: heartbeatsCache
	})).length;
}
/**
* Returns the index of the heartbeat with the earliest date.
* If the heartbeats array is empty, -1 is returned.
*/
function getEarliestHeartbeatIdx(heartbeats) {
	if (heartbeats.length === 0) return -1;
	let earliestHeartbeatIdx = 0;
	let earliestHeartbeatDate = heartbeats[0].date;
	for (let i = 1; i < heartbeats.length; i++) if (heartbeats[i].date < earliestHeartbeatDate) {
		earliestHeartbeatDate = heartbeats[i].date;
		earliestHeartbeatIdx = i;
	}
	return earliestHeartbeatIdx;
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
function registerCoreComponents(variant) {
	_registerComponent(new Component("platform-logger", (container) => new PlatformLoggerServiceImpl(container), "PRIVATE"));
	_registerComponent(new Component("heartbeat", (container) => new HeartbeatServiceImpl(container), "PRIVATE"));
	registerVersion(name$r, version$1$1, variant);
	registerVersion(name$r, version$1$1, "esm2020");
	registerVersion("fire-js", "");
}
/**
* Firebase App
*
* @remarks This package coordinates the communication between the different Firebase components
* @packageDocumentation
*/
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
registerCoreComponents("");
// node_modules/firebase/app/dist/esm/index.esm.js
/**
* @license
* Copyright 2020 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
registerVersion("firebase", "13.3.0", "app");
// node_modules/@firebase/installations/dist/esm/index.esm.js
var name = "@firebase/installations";
var version$1 = "0.6.24";
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var PENDING_TIMEOUT_MS = 1e4;
var PACKAGE_VERSION = `w:${version$1}`;
var INTERNAL_AUTH_VERSION = "FIS_v2";
var INSTALLATIONS_API_URL = "https://firebaseinstallations.googleapis.com/v1";
var TOKEN_EXPIRATION_BUFFER = 36e5;
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var ERROR_FACTORY$1 = new ErrorFactory("installations", "Installations", {
	["missing-app-config-values"]: "Missing App configuration value: \"{$valueName}\"",
	["not-registered"]: "Firebase Installation is not registered.",
	["installation-not-found"]: "Firebase Installation not found.",
	["request-failed"]: "{$requestName} request failed with error \"{$serverCode} {$serverStatus}: {$serverMessage}\"",
	["app-offline"]: "Could not process request. Application offline.",
	["delete-pending-registration"]: "Can't delete installation while there is a pending registration request."
});
/** Returns true if error is a FirebaseError that is based on an error from the server. */
function isServerError(error) {
	return error instanceof FirebaseError && error.code.includes("request-failed");
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
function getInstallationsEndpoint({ projectId }) {
	return `${INSTALLATIONS_API_URL}/projects/${projectId}/installations`;
}
function extractAuthTokenInfoFromResponse(response) {
	return {
		token: response.token,
		requestStatus: 2,
		expiresIn: getExpiresInFromResponseExpiresIn(response.expiresIn),
		creationTime: Date.now()
	};
}
async function getErrorFromResponse(requestName, response) {
	const errorData = (await response.json()).error;
	return ERROR_FACTORY$1.create("request-failed", {
		requestName,
		serverCode: errorData.code,
		serverMessage: errorData.message,
		serverStatus: errorData.status
	});
}
function getHeaders$1({ apiKey }) {
	return new Headers({
		"Content-Type": "application/json",
		Accept: "application/json",
		"x-goog-api-key": apiKey
	});
}
function getHeadersWithAuth(appConfig, { refreshToken }) {
	const headers = getHeaders$1(appConfig);
	headers.append("Authorization", getAuthorizationHeader(refreshToken));
	return headers;
}
/**
* Calls the passed in fetch wrapper and returns the response.
* If the returned response has a status of 5xx, re-runs the function once and
* returns the response.
*/
async function retryIfServerError(fn) {
	const result = await fn();
	if (result.status >= 500 && result.status < 600) return fn();
	return result;
}
function getExpiresInFromResponseExpiresIn(responseExpiresIn) {
	return Number(responseExpiresIn.replace("s", "000"));
}
function getAuthorizationHeader(refreshToken) {
	return `${INTERNAL_AUTH_VERSION} ${refreshToken}`;
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
async function createInstallationRequest({ appConfig, heartbeatServiceProvider }, { fid }) {
	const endpoint = getInstallationsEndpoint(appConfig);
	const headers = getHeaders$1(appConfig);
	const heartbeatService = heartbeatServiceProvider.getImmediate({ optional: true });
	if (heartbeatService) {
		const heartbeatsHeader = await heartbeatService.getHeartbeatsHeader();
		if (heartbeatsHeader) headers.append("x-firebase-client", heartbeatsHeader);
	}
	const body = {
		fid,
		authVersion: INTERNAL_AUTH_VERSION,
		appId: appConfig.appId,
		sdkVersion: PACKAGE_VERSION
	};
	const request = {
		method: "POST",
		headers,
		body: JSON.stringify(body)
	};
	const response = await retryIfServerError(() => fetch(endpoint, request));
	if (response.ok) {
		const responseValue = await response.json();
		return {
			fid: responseValue.fid || fid,
			registrationStatus: 2,
			refreshToken: responseValue.refreshToken,
			authToken: extractAuthTokenInfoFromResponse(responseValue.authToken)
		};
	} else throw await getErrorFromResponse("Create Installation", response);
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/** Returns a promise that resolves after given time passes. */
function sleep$1(ms) {
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
function bufferToBase64UrlSafe(array) {
	return btoa(String.fromCharCode(...array)).replace(/\+/g, "-").replace(/\//g, "_");
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var VALID_FID_PATTERN = /^[cdef][\w-]{21}$/;
var INVALID_FID = "";
/**
* Generates a new FID using random values from Web Crypto API.
* Returns an empty string if FID generation fails for any reason.
*/
function generateFid() {
	try {
		const fidByteArray = /* @__PURE__ */ new Uint8Array(17);
		(self.crypto || self.msCrypto).getRandomValues(fidByteArray);
		fidByteArray[0] = 112 + fidByteArray[0] % 16;
		const fid = encode(fidByteArray);
		return VALID_FID_PATTERN.test(fid) ? fid : INVALID_FID;
	} catch {
		return INVALID_FID;
	}
}
/** Converts a FID Uint8Array to a base64 string representation. */
function encode(fidByteArray) {
	return bufferToBase64UrlSafe(fidByteArray).substr(0, 22);
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/** Returns a string key that can be used to identify the app. */
function getKey$1(appConfig) {
	return `${appConfig.appName}!${appConfig.appId}`;
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var fidChangeCallbacks = /* @__PURE__ */ new Map();
/**
* Calls the onIdChange callbacks with the new FID value, and broadcasts the
* change to other tabs.
*/
function fidChanged(appConfig, fid) {
	const key = getKey$1(appConfig);
	callFidChangeCallbacks(key, fid);
	broadcastFidChange(key, fid);
}
function callFidChangeCallbacks(key, fid) {
	const callbacks = fidChangeCallbacks.get(key);
	if (!callbacks) return;
	for (const callback of callbacks) callback(fid);
}
function broadcastFidChange(key, fid) {
	const channel = getBroadcastChannel();
	if (channel) channel.postMessage({
		key,
		fid
	});
	closeBroadcastChannel();
}
var broadcastChannel = null;
/** Opens and returns a BroadcastChannel if it is supported by the browser. */
function getBroadcastChannel() {
	if (!broadcastChannel && "BroadcastChannel" in self) {
		broadcastChannel = new BroadcastChannel("[Firebase] FID Change");
		broadcastChannel.onmessage = (e) => {
			callFidChangeCallbacks(e.data.key, e.data.fid);
		};
	}
	return broadcastChannel;
}
function closeBroadcastChannel() {
	if (fidChangeCallbacks.size === 0 && broadcastChannel) {
		broadcastChannel.close();
		broadcastChannel = null;
	}
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var DATABASE_NAME$1 = "firebase-installations-database";
var DATABASE_VERSION$1 = 1;
var OBJECT_STORE_NAME = "firebase-installations-store";
var dbPromise$1 = null;
function getDbPromise$1() {
	if (!dbPromise$1) dbPromise$1 = openDB(DATABASE_NAME$1, DATABASE_VERSION$1, { upgrade: (db, oldVersion) => {
		switch (oldVersion) {
			case 0: db.createObjectStore(OBJECT_STORE_NAME);
		}
	} });
	return dbPromise$1;
}
/** Assigns or overwrites the record for the given key with the given value. */
async function set(appConfig, value) {
	const key = getKey$1(appConfig);
	const tx = (await getDbPromise$1()).transaction(OBJECT_STORE_NAME, "readwrite");
	const objectStore = tx.objectStore(OBJECT_STORE_NAME);
	const oldValue = await objectStore.get(key);
	await objectStore.put(value, key);
	await tx.done;
	if (!oldValue || oldValue.fid !== value.fid) fidChanged(appConfig, value.fid);
	return value;
}
/** Removes record(s) from the objectStore that match the given key. */
async function remove(appConfig) {
	const key = getKey$1(appConfig);
	const tx = (await getDbPromise$1()).transaction(OBJECT_STORE_NAME, "readwrite");
	await tx.objectStore(OBJECT_STORE_NAME).delete(key);
	await tx.done;
}
/**
* Atomically updates a record with the result of updateFn, which gets
* called with the current value. If newValue is undefined, the record is
* deleted instead.
* @return Updated value
*/
async function update(appConfig, updateFn) {
	const key = getKey$1(appConfig);
	const tx = (await getDbPromise$1()).transaction(OBJECT_STORE_NAME, "readwrite");
	const store = tx.objectStore(OBJECT_STORE_NAME);
	const oldValue = await store.get(key);
	const newValue = updateFn(oldValue);
	if (newValue === void 0) await store.delete(key);
	else await store.put(newValue, key);
	await tx.done;
	if (newValue && (!oldValue || oldValue.fid !== newValue.fid)) fidChanged(appConfig, newValue.fid);
	return newValue;
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* Updates and returns the InstallationEntry from the database.
* Also triggers a registration request if it is necessary and possible.
*/
async function getInstallationEntry(installations) {
	let registrationPromise;
	const installationEntry = await update(installations.appConfig, (oldEntry) => {
		const entryWithPromise = triggerRegistrationIfNecessary(installations, updateOrCreateInstallationEntry(oldEntry));
		registrationPromise = entryWithPromise.registrationPromise;
		return entryWithPromise.installationEntry;
	});
	if (installationEntry.fid === INVALID_FID) return { installationEntry: await registrationPromise };
	return {
		installationEntry,
		registrationPromise
	};
}
/**
* Creates a new Installation Entry if one does not exist.
* Also clears timed out pending requests.
*/
function updateOrCreateInstallationEntry(oldEntry) {
	return clearTimedOutRequest(oldEntry || {
		fid: generateFid(),
		registrationStatus: 0
	});
}
/**
* If the Firebase Installation is not registered yet, this will trigger the
* registration and return an InProgressInstallationEntry.
*
* If registrationPromise does not exist, the installationEntry is guaranteed
* to be registered.
*/
function triggerRegistrationIfNecessary(installations, installationEntry) {
	if (installationEntry.registrationStatus === 0) {
		if (!navigator.onLine) return {
			installationEntry,
			registrationPromise: Promise.reject(ERROR_FACTORY$1.create("app-offline"))
		};
		const inProgressEntry = {
			fid: installationEntry.fid,
			registrationStatus: 1,
			registrationTime: Date.now()
		};
		return {
			installationEntry: inProgressEntry,
			registrationPromise: registerInstallation(installations, inProgressEntry)
		};
	} else if (installationEntry.registrationStatus === 1) return {
		installationEntry,
		registrationPromise: waitUntilFidRegistration(installations)
	};
	else return { installationEntry };
}
/** This will be executed only once for each new Firebase Installation. */
async function registerInstallation(installations, installationEntry) {
	try {
		const registeredInstallationEntry = await createInstallationRequest(installations, installationEntry);
		return set(installations.appConfig, registeredInstallationEntry);
	} catch (e) {
		if (isServerError(e) && e.customData.serverCode === 409) await remove(installations.appConfig);
		else await set(installations.appConfig, {
			fid: installationEntry.fid,
			registrationStatus: 0
		});
		throw e;
	}
}
/** Call if FID registration is pending in another request. */
async function waitUntilFidRegistration(installations) {
	let entry = await updateInstallationRequest(installations.appConfig);
	while (entry.registrationStatus === 1) {
		await sleep$1(100);
		entry = await updateInstallationRequest(installations.appConfig);
	}
	if (entry.registrationStatus === 0) {
		const { installationEntry, registrationPromise } = await getInstallationEntry(installations);
		if (registrationPromise) return registrationPromise;
		else return installationEntry;
	}
	return entry;
}
/**
* Called only if there is a CreateInstallation request in progress.
*
* Updates the InstallationEntry in the DB based on the status of the
* CreateInstallation request.
*
* Returns the updated InstallationEntry.
*/
function updateInstallationRequest(appConfig) {
	return update(appConfig, (oldEntry) => {
		if (!oldEntry) throw ERROR_FACTORY$1.create("installation-not-found");
		return clearTimedOutRequest(oldEntry);
	});
}
function clearTimedOutRequest(entry) {
	if (hasInstallationRequestTimedOut(entry)) return {
		fid: entry.fid,
		registrationStatus: 0
	};
	return entry;
}
function hasInstallationRequestTimedOut(installationEntry) {
	return installationEntry.registrationStatus === 1 && installationEntry.registrationTime + PENDING_TIMEOUT_MS < Date.now();
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
async function generateAuthTokenRequest({ appConfig, heartbeatServiceProvider }, installationEntry) {
	const endpoint = getGenerateAuthTokenEndpoint(appConfig, installationEntry);
	const headers = getHeadersWithAuth(appConfig, installationEntry);
	const heartbeatService = heartbeatServiceProvider.getImmediate({ optional: true });
	if (heartbeatService) {
		const heartbeatsHeader = await heartbeatService.getHeartbeatsHeader();
		if (heartbeatsHeader) headers.append("x-firebase-client", heartbeatsHeader);
	}
	const body = { installation: {
		sdkVersion: PACKAGE_VERSION,
		appId: appConfig.appId
	} };
	const request = {
		method: "POST",
		headers,
		body: JSON.stringify(body)
	};
	const response = await retryIfServerError(() => fetch(endpoint, request));
	if (response.ok) return extractAuthTokenInfoFromResponse(await response.json());
	else throw await getErrorFromResponse("Generate Auth Token", response);
}
function getGenerateAuthTokenEndpoint(appConfig, { fid }) {
	return `${getInstallationsEndpoint(appConfig)}/${fid}/authTokens:generate`;
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* Returns a valid authentication token for the installation. Generates a new
* token if one doesn't exist, is expired or about to expire.
*
* Should only be called if the Firebase Installation is registered.
*/
async function refreshAuthToken(installations, forceRefresh = false) {
	let tokenPromise;
	const entry = await update(installations.appConfig, (oldEntry) => {
		if (!isEntryRegistered(oldEntry)) throw ERROR_FACTORY$1.create("not-registered");
		const oldAuthToken = oldEntry.authToken;
		if (!forceRefresh && isAuthTokenValid(oldAuthToken)) return oldEntry;
		else if (oldAuthToken.requestStatus === 1) {
			tokenPromise = waitUntilAuthTokenRequest(installations, forceRefresh);
			return oldEntry;
		} else {
			if (!navigator.onLine) throw ERROR_FACTORY$1.create("app-offline");
			const inProgressEntry = makeAuthTokenRequestInProgressEntry(oldEntry);
			tokenPromise = fetchAuthTokenFromServer(installations, inProgressEntry);
			return inProgressEntry;
		}
	});
	return tokenPromise ? await tokenPromise : entry.authToken;
}
/**
* Call only if FID is registered and Auth Token request is in progress.
*
* Waits until the current pending request finishes. If the request times out,
* tries once in this thread as well.
*/
async function waitUntilAuthTokenRequest(installations, forceRefresh) {
	let entry = await updateAuthTokenRequest(installations.appConfig);
	while (entry.authToken.requestStatus === 1) {
		await sleep$1(100);
		entry = await updateAuthTokenRequest(installations.appConfig);
	}
	const authToken = entry.authToken;
	if (authToken.requestStatus === 0) return refreshAuthToken(installations, forceRefresh);
	else return authToken;
}
/**
* Called only if there is a GenerateAuthToken request in progress.
*
* Updates the InstallationEntry in the DB based on the status of the
* GenerateAuthToken request.
*
* Returns the updated InstallationEntry.
*/
function updateAuthTokenRequest(appConfig) {
	return update(appConfig, (oldEntry) => {
		if (!isEntryRegistered(oldEntry)) throw ERROR_FACTORY$1.create("not-registered");
		const oldAuthToken = oldEntry.authToken;
		if (hasAuthTokenRequestTimedOut(oldAuthToken)) return {
			...oldEntry,
			authToken: { requestStatus: 0 }
		};
		return oldEntry;
	});
}
async function fetchAuthTokenFromServer(installations, installationEntry) {
	try {
		const authToken = await generateAuthTokenRequest(installations, installationEntry);
		const updatedInstallationEntry = {
			...installationEntry,
			authToken
		};
		await set(installations.appConfig, updatedInstallationEntry);
		return authToken;
	} catch (e) {
		if (isServerError(e) && (e.customData.serverCode === 401 || e.customData.serverCode === 404)) await remove(installations.appConfig);
		else {
			const updatedInstallationEntry = {
				...installationEntry,
				authToken: { requestStatus: 0 }
			};
			await set(installations.appConfig, updatedInstallationEntry);
		}
		throw e;
	}
}
function isEntryRegistered(installationEntry) {
	return installationEntry !== void 0 && installationEntry.registrationStatus === 2;
}
function isAuthTokenValid(authToken) {
	return authToken.requestStatus === 2 && !isAuthTokenExpired(authToken);
}
function isAuthTokenExpired(authToken) {
	const now = Date.now();
	return now < authToken.creationTime || authToken.creationTime + authToken.expiresIn < now + TOKEN_EXPIRATION_BUFFER;
}
/** Returns an updated InstallationEntry with an InProgressAuthToken. */
function makeAuthTokenRequestInProgressEntry(oldEntry) {
	const inProgressAuthToken = {
		requestStatus: 1,
		requestTime: Date.now()
	};
	return {
		...oldEntry,
		authToken: inProgressAuthToken
	};
}
function hasAuthTokenRequestTimedOut(authToken) {
	return authToken.requestStatus === 1 && authToken.requestTime + PENDING_TIMEOUT_MS < Date.now();
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* Creates a Firebase Installation if there isn't one for the app and
* returns the Installation ID.
* @param installations - The `Installations` instance.
*
* @public
*/
async function getId(installations) {
	const installationsImpl = installations;
	const { installationEntry, registrationPromise } = await getInstallationEntry(installationsImpl);
	if (registrationPromise) registrationPromise.catch(console.error);
	else refreshAuthToken(installationsImpl).catch(console.error);
	return installationEntry.fid;
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* Returns a Firebase Installations auth token, identifying the current
* Firebase Installation.
* @param installations - The `Installations` instance.
* @param forceRefresh - Force refresh regardless of token expiration.
*
* @public
*/
async function getToken(installations, forceRefresh = false) {
	const installationsImpl = installations;
	await completeInstallationRegistration(installationsImpl);
	return (await refreshAuthToken(installationsImpl, forceRefresh)).token;
}
async function completeInstallationRegistration(installations) {
	const { registrationPromise } = await getInstallationEntry(installations);
	if (registrationPromise) await registrationPromise;
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2020 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
function extractAppConfig$1(app) {
	if (!app || !app.options) throw getMissingValueError$1("App Configuration");
	if (!app.name) throw getMissingValueError$1("App Name");
	for (const keyName of [
		"projectId",
		"apiKey",
		"appId"
	]) if (!app.options[keyName]) throw getMissingValueError$1(keyName);
	return {
		appName: app.name,
		projectId: app.options.projectId,
		apiKey: app.options.apiKey,
		appId: app.options.appId
	};
}
function getMissingValueError$1(valueName) {
	return ERROR_FACTORY$1.create("missing-app-config-values", { valueName });
}
/**
* @license
* Copyright 2020 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var INSTALLATIONS_NAME = "installations";
var INSTALLATIONS_NAME_INTERNAL = "installations-internal";
var publicFactory = (container) => {
	const app = container.getProvider("app").getImmediate();
	return {
		app,
		appConfig: extractAppConfig$1(app),
		heartbeatServiceProvider: _getProvider(app, "heartbeat"),
		_delete: () => Promise.resolve()
	};
};
var internalFactory = (container) => {
	const installations = _getProvider(container.getProvider("app").getImmediate(), INSTALLATIONS_NAME).getImmediate();
	return {
		getId: () => getId(installations),
		getToken: (forceRefresh) => getToken(installations, forceRefresh)
	};
};
function registerInstallations() {
	_registerComponent(new Component(INSTALLATIONS_NAME, publicFactory, "PUBLIC"));
	_registerComponent(new Component(INSTALLATIONS_NAME_INTERNAL, internalFactory, "PRIVATE"));
}
/**
* The Firebase Installations Web SDK.
* This SDK does not work in a Node.js environment.
*
* @packageDocumentation
*/
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
registerInstallations();
registerVersion(name, version$1);
registerVersion(name, version$1, "esm2020");
// node_modules/@firebase/messaging/dist/esm/index.sw.esm.js
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var DEFAULT_VAPID_KEY = "BDOU99-h67HcA6JeFXHbSNMu7e2yNNu3RzoMj8TM4W88jITfq7ZmPvIM1Iv-4_l2LxQcYwhqby2xGpWwzjfAnG4";
var ENDPOINT = "https://fcmregistrations.googleapis.com/v1";
/** Key of FCM Payload in Notification's data field. */
var FCM_MSG = "FCM_MSG";
var CONSOLE_CAMPAIGN_ID = "google.c.a.c_id";
var MAX_NUMBER_OF_EVENTS_PER_LOG_REQUEST = 1e3;
var MAX_RETRIES = 3;
var LOG_INTERVAL_IN_MS = 864e5;
var DEFAULT_BACKOFF_TIME_MS = 5e3;
var FCM_LOG_SOURCE = 1249;
var SDK_PLATFORM_WEB = 3;
var EVENT_MESSAGE_DELIVERED = 1;
var MessageType$1;
(function(MessageType) {
	MessageType[MessageType["DATA_MESSAGE"] = 1] = "DATA_MESSAGE";
	MessageType[MessageType["DISPLAY_NOTIFICATION"] = 3] = "DISPLAY_NOTIFICATION";
})(MessageType$1 || (MessageType$1 = {}));
/**
* @license
* Copyright 2018 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except
* in compliance with the License. You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software distributed under the License
* is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express
* or implied. See the License for the specific language governing permissions and limitations under
* the License.
*/
var MessageType;
(function(MessageType) {
	MessageType["PUSH_RECEIVED"] = "push-received";
	MessageType["NOTIFICATION_CLICKED"] = "notification-clicked";
	MessageType["FID_REGISTERED"] = "fid-registered";
})(MessageType || (MessageType = {}));
/**
* @license
* Copyright 2017 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
function arrayToBase64(array) {
	const uint8Array = new Uint8Array(array);
	return btoa(String.fromCharCode(...uint8Array)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function base64ToArray(base64String) {
	const base64 = (base64String + "=".repeat((4 - base64String.length % 4) % 4)).replace(/\-/g, "+").replace(/_/g, "/");
	const rawData = atob(base64);
	const outputArray = new Uint8Array(rawData.length);
	for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
	return outputArray;
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var OLD_DB_NAME = "fcm_token_details_db";
/**
* The last DB version of 'fcm_token_details_db' was 4. This is one higher, so that the upgrade
* callback is called for all versions of the old DB.
*/
var OLD_DB_VERSION = 5;
var OLD_OBJECT_STORE_NAME = "fcm_token_object_Store";
async function migrateOldDatabase(senderId) {
	if ("databases" in indexedDB) {
		if (!(await indexedDB.databases()).map((db) => db.name).includes(OLD_DB_NAME)) return null;
	}
	let tokenDetails = null;
	(await openDB(OLD_DB_NAME, OLD_DB_VERSION, { upgrade: async (db, oldVersion, newVersion, upgradeTransaction) => {
		if (oldVersion < 2) return;
		if (!db.objectStoreNames.contains(OLD_OBJECT_STORE_NAME)) return;
		const objectStore = upgradeTransaction.objectStore(OLD_OBJECT_STORE_NAME);
		const value = await objectStore.index("fcmSenderId").get(senderId);
		await objectStore.clear();
		if (!value) return;
		if (oldVersion === 2) {
			const oldDetails = value;
			if (!oldDetails.auth || !oldDetails.p256dh || !oldDetails.endpoint) return;
			tokenDetails = {
				token: oldDetails.fcmToken,
				createTime: oldDetails.createTime ?? Date.now(),
				subscriptionOptions: {
					auth: oldDetails.auth,
					p256dh: oldDetails.p256dh,
					endpoint: oldDetails.endpoint,
					swScope: oldDetails.swScope,
					vapidKey: typeof oldDetails.vapidKey === "string" ? oldDetails.vapidKey : arrayToBase64(oldDetails.vapidKey)
				}
			};
		} else if (oldVersion === 3) {
			const oldDetails = value;
			tokenDetails = {
				token: oldDetails.fcmToken,
				createTime: oldDetails.createTime,
				subscriptionOptions: {
					auth: arrayToBase64(oldDetails.auth),
					p256dh: arrayToBase64(oldDetails.p256dh),
					endpoint: oldDetails.endpoint,
					swScope: oldDetails.swScope,
					vapidKey: arrayToBase64(oldDetails.vapidKey)
				}
			};
		} else if (oldVersion === 4) {
			const oldDetails = value;
			tokenDetails = {
				token: oldDetails.fcmToken,
				createTime: oldDetails.createTime,
				subscriptionOptions: {
					auth: arrayToBase64(oldDetails.auth),
					p256dh: arrayToBase64(oldDetails.p256dh),
					endpoint: oldDetails.endpoint,
					swScope: oldDetails.swScope,
					vapidKey: arrayToBase64(oldDetails.vapidKey)
				}
			};
		}
	} })).close();
	await deleteDB(OLD_DB_NAME);
	await deleteDB("fcm_vapid_details_db");
	await deleteDB("undefined");
	return checkTokenDetails(tokenDetails) ? tokenDetails : null;
}
function checkTokenDetails(tokenDetails) {
	if (!tokenDetails || !tokenDetails.subscriptionOptions) return false;
	const { subscriptionOptions } = tokenDetails;
	return typeof tokenDetails.createTime === "number" && tokenDetails.createTime > 0 && typeof tokenDetails.token === "string" && tokenDetails.token.length > 0 && typeof subscriptionOptions.auth === "string" && subscriptionOptions.auth.length > 0 && typeof subscriptionOptions.p256dh === "string" && subscriptionOptions.p256dh.length > 0 && typeof subscriptionOptions.endpoint === "string" && subscriptionOptions.endpoint.length > 0 && typeof subscriptionOptions.swScope === "string" && subscriptionOptions.swScope.length > 0 && typeof subscriptionOptions.vapidKey === "string" && subscriptionOptions.vapidKey.length > 0;
}
/**
* @license
* Copyright 2017 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var ERROR_FACTORY = new ErrorFactory("messaging", "Messaging", {
	["missing-app-config-values"]: "Missing App configuration value: \"{$valueName}\"",
	["only-available-in-window"]: "This method is available in a Window context.",
	["only-available-in-sw"]: "This method is available in a service worker context.",
	["permission-default"]: "The notification permission was not granted and dismissed instead.",
	["permission-blocked"]: "The notification permission was not granted and blocked instead.",
	["unsupported-browser"]: "This browser doesn't support the API's required to use the Firebase SDK.",
	["indexed-db-unsupported"]: "This browser doesn't support indexedDb.open() (ex. Safari iFrame, Firefox Private Browsing, etc)",
	["failed-service-worker-registration"]: "We are unable to register the default service worker. {$browserErrorMessage}",
	["token-subscribe-failed"]: "A problem occurred while subscribing the user to FCM: {$errorInfo}",
	["token-subscribe-no-token"]: "FCM returned no token when subscribing the user to push.",
	["fid-registration-failed"]: "A problem occurred while creating an FCM registration via FID: {$errorInfo}",
	["fid-unregister-failed"]: "A problem occurred while unregistering the FCM registration via FID: {$errorInfo}",
	["fid-registration-idb-schema-unavailable"]: "Unable to read or persist FID registration metadata because the messaging IndexedDB schema is unavailable (for example, the database could not be upgraded to the latest version).",
	["token-unsubscribe-failed"]: "A problem occurred while unsubscribing the user from FCM: {$errorInfo}",
	["token-update-failed"]: "A problem occurred while updating the user from FCM: {$errorInfo}",
	["token-update-no-token"]: "FCM returned no token when updating the user to push.",
	["use-sw-after-get-token"]: "The useServiceWorker() method may only be called once and must be called before calling getToken() to ensure your service worker is used.",
	["invalid-sw-registration"]: "The input to useServiceWorker() must be a ServiceWorkerRegistration.",
	["invalid-bg-handler"]: "The input to setBackgroundMessageHandler() must be a function.",
	["invalid-vapid-key"]: "The public VAPID key must be a string.",
	["use-vapid-key-after-get-token"]: "The usePublicVapidKey() method may only be called once and must be called before calling getToken() to ensure your VAPID key is used.",
	["invalid-on-registered-handler"]: "No onRegistered callback handler was provided or registered. Implement onRegistered() before register()."
});
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var DATABASE_NAME = "firebase-messaging-database";
var DATABASE_VERSION = 2;
var TOKEN_OBJECT_STORE_NAME = "firebase-messaging-store";
var FID_REGISTRATION_OBJECT_STORE_NAME = "firebase-messaging-fid-registration-store";
var idbImpl = {
	openDB,
	deleteDB
};
var dbPromise = null;
function migrateMessagingDb(upgradeDb, oldVersion, targetSchemaVersion) {
	switch (oldVersion) {
		case 0:
			upgradeDb.createObjectStore(TOKEN_OBJECT_STORE_NAME);
			if (targetSchemaVersion === 1) break;
		case 1: if (targetSchemaVersion === 2) upgradeDb.createObjectStore(FID_REGISTRATION_OBJECT_STORE_NAME);
	}
}
function createOpenDbOptions(targetSchemaVersion) {
	return {
		upgrade: (upgradeDb, oldVersion) => {
			migrateMessagingDb(upgradeDb, oldVersion, targetSchemaVersion);
		},
		blocked: () => {},
		blocking: (_currentVersion, _blockedVersion, event) => {
			dbPromise = null;
			event.target?.close();
		},
		terminated: () => {
			dbPromise = null;
		}
	};
}
function getDbPromise() {
	if (!dbPromise) dbPromise = idbImpl.openDB(DATABASE_NAME, DATABASE_VERSION, createOpenDbOptions(2)).catch(() => idbImpl.openDB(DATABASE_NAME, 1, createOpenDbOptions(1)));
	return dbPromise;
}
function hasObjectStore(db, storeName) {
	return db.objectStoreNames.contains(storeName);
}
function assertFidRegistrationObjectStore(db) {
	if (!hasObjectStore(db, FID_REGISTRATION_OBJECT_STORE_NAME)) throw ERROR_FACTORY.create("fid-registration-idb-schema-unavailable");
}
async function dbGet(firebaseDependencies) {
	const key = getKey(firebaseDependencies);
	const tokenDetails = await (await getDbPromise()).transaction(TOKEN_OBJECT_STORE_NAME).objectStore(TOKEN_OBJECT_STORE_NAME).get(key);
	if (tokenDetails) return tokenDetails;
	else {
		const oldTokenDetails = await migrateOldDatabase(firebaseDependencies.appConfig.senderId);
		if (oldTokenDetails) {
			await dbSet(firebaseDependencies, oldTokenDetails);
			return oldTokenDetails;
		}
	}
}
async function dbSet(firebaseDependencies, tokenDetails) {
	const key = getKey(firebaseDependencies);
	const db = await getDbPromise();
	const stores = [TOKEN_OBJECT_STORE_NAME];
	const hasFidStore = hasObjectStore(db, FID_REGISTRATION_OBJECT_STORE_NAME);
	if (hasFidStore) stores.push(FID_REGISTRATION_OBJECT_STORE_NAME);
	const tx = db.transaction(stores, "readwrite");
	await tx.objectStore(TOKEN_OBJECT_STORE_NAME).put(tokenDetails, key);
	if (hasFidStore) await tx.objectStore(FID_REGISTRATION_OBJECT_STORE_NAME).delete(key);
	await tx.done;
	return tokenDetails;
}
async function dbRemove(firebaseDependencies) {
	const key = getKey(firebaseDependencies);
	const tx = (await getDbPromise()).transaction(TOKEN_OBJECT_STORE_NAME, "readwrite");
	await tx.objectStore(TOKEN_OBJECT_STORE_NAME).delete(key);
	await tx.done;
}
async function dbGetFidRegistration(firebaseDependencies) {
	const key = getKey(firebaseDependencies);
	const db = await getDbPromise();
	assertFidRegistrationObjectStore(db);
	return await db.transaction(FID_REGISTRATION_OBJECT_STORE_NAME).objectStore(FID_REGISTRATION_OBJECT_STORE_NAME).get(key);
}
async function dbSetFidRegistration(firebaseDependencies, details) {
	const key = getKey(firebaseDependencies);
	const db = await getDbPromise();
	assertFidRegistrationObjectStore(db);
	const tx = db.transaction([TOKEN_OBJECT_STORE_NAME, FID_REGISTRATION_OBJECT_STORE_NAME], "readwrite");
	await tx.objectStore(FID_REGISTRATION_OBJECT_STORE_NAME).put(details, key);
	await tx.objectStore(TOKEN_OBJECT_STORE_NAME).delete(key);
	await tx.done;
	return details;
}
async function dbRemoveFidRegistration(firebaseDependencies) {
	const key = getKey(firebaseDependencies);
	const db = await getDbPromise();
	assertFidRegistrationObjectStore(db);
	const tx = db.transaction(FID_REGISTRATION_OBJECT_STORE_NAME, "readwrite");
	await tx.objectStore(FID_REGISTRATION_OBJECT_STORE_NAME).delete(key);
	await tx.done;
}
function getKey({ appConfig }) {
	return appConfig.appId;
}
var version = "0.13.3";
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/** Max attempts (initial fetch + retries) when CreateRegistration `fetch()` throws. */
var FID_REGISTRATION_FETCH_MAX_ATTEMPTS = 3;
/** Base delay in ms; backoff is `BASE * 2^attempt` after each failed attempt. */
var FID_REGISTRATION_FETCH_BASE_BACKOFF_MS = 1e3;
async function requestGetToken(firebaseDependencies, subscriptionOptions) {
	const headers = await getHeaders(firebaseDependencies);
	const body = getBody(subscriptionOptions, firebaseDependencies.appConfig.appName, false);
	const subscribeOptions = {
		method: "POST",
		headers,
		body: JSON.stringify(body)
	};
	let responseData;
	try {
		responseData = await (await fetch(getEndpoint(firebaseDependencies.appConfig), subscribeOptions)).json();
	} catch (err) {
		throw ERROR_FACTORY.create("token-subscribe-failed", { errorInfo: err?.toString() });
	}
	if (responseData.error) {
		const message = responseData.error.message;
		throw ERROR_FACTORY.create("token-subscribe-failed", { errorInfo: message });
	}
	if (!responseData.token) throw ERROR_FACTORY.create("token-subscribe-no-token");
	return responseData.token;
}
async function requestCreateRegistration(firebaseDependencies, subscriptionOptions) {
	const headers = await getHeaders(firebaseDependencies);
	const body = getBody(subscriptionOptions, firebaseDependencies.appConfig.appName, true);
	const subscribeOptions = {
		method: "POST",
		headers,
		body: JSON.stringify(body)
	};
	let response;
	try {
		response = await fetchWithExponentialRetry(() => fetch(getEndpoint(firebaseDependencies.appConfig), subscribeOptions), FID_REGISTRATION_FETCH_MAX_ATTEMPTS, FID_REGISTRATION_FETCH_BASE_BACKOFF_MS);
	} catch (err) {
		throw ERROR_FACTORY.create("fid-registration-failed", { errorInfo: err?.toString() });
	}
	if (response.ok) return { responseFid: await parseCreateRegistrationSuccessFid(response) };
	let responseData;
	try {
		responseData = await response.json();
	} catch (err) {
		throw ERROR_FACTORY.create("fid-registration-failed", { errorInfo: response.statusText });
	}
	const message = responseData.error?.message ?? response.statusText;
	throw ERROR_FACTORY.create("fid-registration-failed", { errorInfo: message });
}
/**
* Deletes an FCM Web registration via DeleteRegistration using the Firebase Installation ID (FID).
*/
async function requestDeleteRegistration(firebaseDependencies, fid) {
	const options = {
		method: "DELETE",
		headers: await getHeaders(firebaseDependencies)
	};
	let response;
	try {
		response = await fetch(`${getEndpoint(firebaseDependencies.appConfig)}/${fid}`, options);
	} catch (err) {
		throw ERROR_FACTORY.create("fid-unregister-failed", { errorInfo: err?.toString() });
	}
	if (response.ok) return;
	try {
		throw (await response.json()).error?.message ?? response.statusText;
	} catch (err) {
		throw ERROR_FACTORY.create("fid-unregister-failed", { errorInfo: typeof err === "string" && err || response.statusText || err?.toString() });
	}
}
/**
* Parses a successful CreateRegistration body. The backend must return JSON with a non-empty
* string `name`: a resource name `projects/{projectId}/registrations/{fid}`
*/
async function parseCreateRegistrationSuccessFid(response) {
	const text = await response.text();
	if (!text.trim()) throw ERROR_FACTORY.create("fid-registration-failed", { errorInfo: "CreateRegistration succeeded but response body is empty" });
	let data;
	try {
		data = JSON.parse(text);
	} catch {
		throw ERROR_FACTORY.create("fid-registration-failed", { errorInfo: "CreateRegistration succeeded but response body is not valid JSON" });
	}
	const name = data.name;
	if (typeof name !== "string" || name.length === 0) throw ERROR_FACTORY.create("fid-registration-failed", { errorInfo: "CreateRegistration succeeded but response did not include a non-empty name" });
	return parseFidFromRegistrationResourceName(name);
}
var REGISTRATIONS_NAME_SEGMENT = "/registrations/";
/** Extracts the Firebase Installation ID from CreateRegistration `name` (resource path). */
function parseFidFromRegistrationResourceName(name) {
	const segmentIndex = name.indexOf(REGISTRATIONS_NAME_SEGMENT);
	if (segmentIndex !== -1) {
		const fid = name.slice(segmentIndex + 15);
		if (fid.length > 0) return fid;
	}
	throw ERROR_FACTORY.create("fid-registration-failed", { errorInfo: "CreateRegistration succeeded but response name is not a valid registration resource name" });
}
async function requestUpdateToken(firebaseDependencies, tokenDetails) {
	const headers = await getHeaders(firebaseDependencies);
	const body = getBody(tokenDetails.subscriptionOptions, firebaseDependencies.appConfig.appName, false);
	const updateOptions = {
		method: "PATCH",
		headers,
		body: JSON.stringify(body)
	};
	let responseData;
	try {
		responseData = await (await fetch(`${getEndpoint(firebaseDependencies.appConfig)}/${tokenDetails.token}`, updateOptions)).json();
	} catch (err) {
		throw ERROR_FACTORY.create("token-update-failed", { errorInfo: err?.toString() });
	}
	if (responseData.error) {
		const message = responseData.error.message;
		throw ERROR_FACTORY.create("token-update-failed", { errorInfo: message });
	}
	if (!responseData.token) throw ERROR_FACTORY.create("token-update-no-token");
	return responseData.token;
}
async function requestDeleteToken(firebaseDependencies, token) {
	const unsubscribeOptions = {
		method: "DELETE",
		headers: await getHeaders(firebaseDependencies)
	};
	try {
		const responseData = await (await fetch(`${getEndpoint(firebaseDependencies.appConfig)}/${token}`, unsubscribeOptions)).json();
		if (responseData.error) {
			const message = responseData.error.message;
			throw ERROR_FACTORY.create("token-unsubscribe-failed", { errorInfo: message });
		}
	} catch (err) {
		throw ERROR_FACTORY.create("token-unsubscribe-failed", { errorInfo: err?.toString() });
	}
}
/**
* Re-runs `operation` when it throws, with exponential backoff between attempts.
* Rethrows the last error if all attempts fail.
*/
async function fetchWithExponentialRetry(operation, maxAttempts, baseBackoffMs) {
	let lastError;
	for (let attempt = 0; attempt < maxAttempts; attempt++) try {
		return await operation();
	} catch (err) {
		lastError = err;
		if (attempt < maxAttempts - 1) {
			const delayMs = baseBackoffMs * Math.pow(2, attempt);
			await new Promise((resolve) => setTimeout(resolve, delayMs));
		}
	}
	throw lastError;
}
function getEndpoint({ projectId }) {
	return `${ENDPOINT}/projects/${projectId}/registrations`;
}
async function getHeaders({ appConfig, installations }) {
	const authToken = await installations.getToken();
	return new Headers({
		"Content-Type": "application/json",
		Accept: "application/json",
		"x-goog-api-key": appConfig.apiKey,
		"x-goog-firebase-installations-auth": `FIS ${authToken}`
	});
}
/**
* Hostname for the registering web client (e.g. `www.example.com`), or the app name
* (`appNameFallback`) when the scope cannot be resolved (e.g. some test environments).
*/
function getRegistrationOrigin(swScope, appNameFallback) {
	try {
		if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(swScope)) return new URL(swScope).host;
	} catch {}
	try {
		if (typeof self !== "undefined" && self.location?.href) return new URL(swScope, self.location.origin).host;
	} catch {}
	if (typeof self !== "undefined" && self.location?.host) return self.location.host;
	return appNameFallback;
}
function getBody({ p256dh, auth, endpoint, vapidKey, swScope }, appNameFallback, includeSdkVersion) {
	const body = { web: {
		origin: getRegistrationOrigin(swScope, appNameFallback),
		endpoint,
		auth,
		p256dh
	} };
	if (includeSdkVersion) body.fcm_sdk_version = version;
	if (vapidKey !== DEFAULT_VAPID_KEY) body.web.applicationPubKey = vapidKey;
	return body;
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var TOKEN_EXPIRATION_MS = 6048e5;
async function getTokenInternal(messaging) {
	const pushSubscription = await getPushSubscription$1(messaging.swRegistration, messaging.vapidKey);
	const subscriptionOptions = {
		vapidKey: messaging.vapidKey,
		swScope: messaging.swRegistration.scope,
		endpoint: pushSubscription.endpoint,
		auth: arrayToBase64(pushSubscription.getKey("auth")),
		p256dh: arrayToBase64(pushSubscription.getKey("p256dh"))
	};
	const tokenDetails = await dbGet(messaging.firebaseDependencies);
	if (!tokenDetails) return getNewToken(messaging.firebaseDependencies, subscriptionOptions);
	else if (!isTokenValid(tokenDetails.subscriptionOptions, subscriptionOptions)) {
		try {
			await requestDeleteToken(messaging.firebaseDependencies, tokenDetails.token);
		} catch (e) {
			console.warn(e);
		}
		return getNewToken(messaging.firebaseDependencies, subscriptionOptions);
	} else if (Date.now() >= tokenDetails.createTime + TOKEN_EXPIRATION_MS) return updateToken(messaging, {
		token: tokenDetails.token,
		createTime: Date.now(),
		subscriptionOptions
	});
	else return tokenDetails.token;
}
/**
* Legacy getToken() path: there is a token row in IndexedDB. Revoke it with FCM, drop the row, and
* clear any leftover FID registration metadata (apps may mix APIs).
*/
async function revokeLegacyFcmTokenAndClearCaches(messaging, tokenDetails) {
	await requestDeleteToken(messaging.firebaseDependencies, tokenDetails.token);
	await dbRemove(messaging.firebaseDependencies);
	await removeFidRegistrationBestEffort(messaging.firebaseDependencies);
}
/**
* No legacy token row: the client may only have FID-based registration (register() flow). If so,
* delete that registration on the server, always scrub local FID metadata, then surface
* onUnregistered when we actually had an FID.
*/
async function revokeFidRegistrationIfStored(messaging) {
	const fid = (await dbGetFidRegistration(messaging.firebaseDependencies).catch(() => void 0))?.fid;
	if (fid) await requestDeleteRegistration(messaging.firebaseDependencies, fid);
	await removeFidRegistrationBestEffort(messaging.firebaseDependencies);
	if (fid) notifyOnUnregistered(messaging, fid);
}
/**
* Revokes the app's FCM registration: legacy token (getToken/deleteToken) and/or FID-based
* registration (register/unregister), clears local caches, notifies onUnregistered when a stored
* FID existed, then unsubscribes the push subscription when present.
*/
async function revokeRegistrationInternal(messaging) {
	const tokenDetails = await dbGet(messaging.firebaseDependencies);
	if (tokenDetails) await revokeLegacyFcmTokenAndClearCaches(messaging, tokenDetails);
	else await revokeFidRegistrationIfStored(messaging);
	const pushSubscription = await messaging.swRegistration.pushManager.getSubscription();
	if (pushSubscription) return pushSubscription.unsubscribe();
	return true;
}
async function updateToken(messaging, tokenDetails) {
	try {
		const updatedToken = await requestUpdateToken(messaging.firebaseDependencies, tokenDetails);
		const updatedTokenDetails = {
			...tokenDetails,
			token: updatedToken,
			createTime: Date.now()
		};
		await dbSet(messaging.firebaseDependencies, updatedTokenDetails);
		return updatedToken;
	} catch (e) {
		throw e;
	}
}
async function getNewToken(firebaseDependencies, subscriptionOptions) {
	const tokenDetails = {
		token: await requestGetToken(firebaseDependencies, subscriptionOptions),
		createTime: Date.now(),
		subscriptionOptions
	};
	await dbSet(firebaseDependencies, tokenDetails);
	return tokenDetails.token;
}
/**
* Gets a PushSubscription for the current user.
*/
async function getPushSubscription$1(swRegistration, vapidKey) {
	const subscription = await swRegistration.pushManager.getSubscription();
	if (subscription) return subscription;
	return swRegistration.pushManager.subscribe({
		userVisibleOnly: true,
		applicationServerKey: base64ToArray(vapidKey)
	});
}
/**
* Checks if the saved tokenDetails object matches the configuration provided.
*/
function isTokenValid(dbOptions, currentOptions) {
	const isVapidKeyEqual = currentOptions.vapidKey === dbOptions.vapidKey;
	const isEndpointEqual = currentOptions.endpoint === dbOptions.endpoint;
	const isAuthEqual = currentOptions.auth === dbOptions.auth;
	const isP256dhEqual = currentOptions.p256dh === dbOptions.p256dh;
	return isVapidKeyEqual && isEndpointEqual && isAuthEqual && isP256dhEqual;
}
/** Clears FID registration metadata; apps may mix legacy getToken() with FID register/unregister. */
async function removeFidRegistrationBestEffort(firebaseDependencies) {
	try {
		await dbRemoveFidRegistration(firebaseDependencies);
	} catch {}
}
function notifyOnRegistered(messaging, fid) {
	const handler = messaging.onRegisteredHandler;
	if (!handler) return;
	if (typeof handler === "function") handler(fid);
	else handler.next(fid);
}
function notifyOnUnregistered(messaging, fid) {
	const handler = messaging.onUnregisteredHandler;
	if (!handler) return;
	if (typeof handler === "function") handler(fid);
	else handler.next(fid);
}
/**
* @license
* Copyright 2020 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
async function updateVapidKey(messaging, vapidKey) {
	if (!!vapidKey) messaging.vapidKey = vapidKey;
	else if (!messaging.vapidKey) messaging.vapidKey = DEFAULT_VAPID_KEY;
}
/**
* @license
* Copyright 2020 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/** Retries when CreateRegistration echoes an FID that does not match Installations.getId(). */
var FID_REGISTRATION_FID_MATCH_MAX_ATTEMPTS = 3;
/**
* For the new FID-based register path:
* - Create (or refresh) an FCM Web registration in the backend via CreateRegistration.
* - Use the FIS auth token produced by the installations instance (implicitly associated with FID).
* - CreateRegistration must echo the installation in `name` (e.g.
*   `projects/{projectId}/registrations/{fid}`); it must match `expectedFid` from
*   Installations.getId(). On mismatch we refresh the auth token and retry, then fail with
*   `fid-registration-failed`.
*/
async function registerFcmRegistrationWithFid(messaging, expectedFid) {
	const pushSubscription = await getPushSubscription(messaging.swRegistration, messaging.vapidKey);
	const subscriptionOptions = {
		vapidKey: messaging.vapidKey,
		swScope: messaging.swRegistration.scope,
		endpoint: pushSubscription.endpoint,
		auth: arrayToBase64(pushSubscription.getKey("auth")),
		p256dh: arrayToBase64(pushSubscription.getKey("p256dh"))
	};
	const installations = messaging.firebaseDependencies.installations;
	for (let attempt = 0; attempt < FID_REGISTRATION_FID_MATCH_MAX_ATTEMPTS; attempt++) {
		const { responseFid } = await requestCreateRegistration(messaging.firebaseDependencies, subscriptionOptions);
		if (responseFid === expectedFid) return;
		if (attempt < 2) await installations.getToken(true);
	}
	throw ERROR_FACTORY.create("fid-registration-failed", { errorInfo: "CreateRegistration response FID does not match Firebase Installation ID" });
}
async function getPushSubscription(swRegistration, vapidKey) {
	const subscription = await swRegistration.pushManager.getSubscription();
	if (subscription) return subscription;
	return swRegistration.pushManager.subscribe({
		userVisibleOnly: true,
		applicationServerKey: base64ToArray(vapidKey)
	});
}
/**
* @license
* Copyright 2026 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* Re-runs FCM FID registration when push subscription keys change (e.g. `pushsubscriptionchange`
* in the service worker). No-op if the app instance was never registered via `register()`.
* Best-effort: callers should catch failures when permission or push may be unavailable.
*/
async function refreshFidRegistrationIfStored(messaging) {
	const stored = await dbGetFidRegistration(messaging.firebaseDependencies).catch(() => void 0);
	if (!stored) return;
	await updateVapidKey(messaging, stored.vapidKey);
	const fid = await messaging.firebaseDependencies.installations.getId();
	await registerFcmRegistrationWithFid(messaging, fid);
	await dbSetFidRegistration(messaging.firebaseDependencies, {
		fid,
		lastRegisterTime: Date.now(),
		vapidKey: messaging.vapidKey
	});
	notifyOnRegistered(messaging, fid);
	return fid;
}
/**
* @license
* Copyright 2020 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
function externalizePayload(internalPayload) {
	const payload = {
		from: internalPayload.from,
		collapseKey: internalPayload.collapse_key,
		messageId: internalPayload.fcmMessageId
	};
	propagateNotificationPayload(payload, internalPayload);
	propagateDataPayload(payload, internalPayload);
	propagateFcmOptions(payload, internalPayload);
	return payload;
}
function propagateNotificationPayload(payload, messagePayloadInternal) {
	if (!messagePayloadInternal.notification) return;
	payload.notification = {};
	const title = messagePayloadInternal.notification.title;
	if (!!title) payload.notification.title = title;
	const body = messagePayloadInternal.notification.body;
	if (!!body) payload.notification.body = body;
	const image = messagePayloadInternal.notification.image;
	if (!!image) payload.notification.image = image;
	const icon = messagePayloadInternal.notification.icon;
	if (!!icon) payload.notification.icon = icon;
}
function propagateDataPayload(payload, messagePayloadInternal) {
	if (!messagePayloadInternal.data) return;
	payload.data = messagePayloadInternal.data;
}
function propagateFcmOptions(payload, messagePayloadInternal) {
	if (!messagePayloadInternal.fcmOptions && !messagePayloadInternal.notification?.click_action) return;
	payload.fcmOptions = {};
	const link = messagePayloadInternal.fcmOptions?.link ?? messagePayloadInternal.notification?.click_action;
	if (!!link) payload.fcmOptions.link = link;
	const analyticsLabel = messagePayloadInternal.fcmOptions?.analytics_label;
	if (!!analyticsLabel) payload.fcmOptions.analyticsLabel = analyticsLabel;
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
function isConsoleMessage(data) {
	return typeof data === "object" && !!data && CONSOLE_CAMPAIGN_ID in data;
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/** Returns a promise that resolves after given time passes. */
function sleep(ms) {
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var LOG_ENDPOINT = "https://play.google.com/log?format=json_proto3";
/** First flush ASAP (next timer turn); `_dispatchLogEvents` reschedules with `LOG_INTERVAL_IN_MS`. */
var INITIAL_LOG_FLUSH_DELAY_MS = 0;
var FCM_TRANSPORT_KEY = _mergeStrings("AzSCbw63g1R0nCw85jG8", "Iaya3yLKwmgvh7cF0q4");
function startLoggingService(messaging) {
	if (messaging.logQueue.state === "stopped" && messaging.logEvents.length > 0) _processQueue(messaging, INITIAL_LOG_FLUSH_DELAY_MS);
}
/**
*
* @param messaging the messaging instance.
* @param offsetInMs this method execute after `offsetInMs` elapsed .
*/
function _processQueue(messaging, offsetInMs) {
	if (messaging.logQueue.state === "scheduled") clearTimeout(messaging.logQueue.timerId);
	messaging.logQueue = { state: "stopped" };
	if (!messaging.deliveryMetricsExportedToBigQueryEnabled) {
		messaging.logEvents = [];
		return;
	}
	messaging.logQueue = {
		state: "scheduled",
		timerId: setTimeout(async () => {
			messaging.logQueue = { state: "flushing" };
			if (!messaging.logEvents.length) return _processQueue(messaging, LOG_INTERVAL_IN_MS);
			await _dispatchLogEvents(messaging);
		}, offsetInMs)
	};
}
async function _dispatchLogEvents(messaging) {
	const eventsToSend = messaging.logEvents;
	messaging.logEvents = [];
	for (let i = 0, n = eventsToSend.length; i < n; i += MAX_NUMBER_OF_EVENTS_PER_LOG_REQUEST) {
		const batch = eventsToSend.slice(i, i + MAX_NUMBER_OF_EVENTS_PER_LOG_REQUEST);
		if (!batch.length) break;
		const logRequest = _createLogRequest(batch);
		let retryCount = 0, response = {};
		do {
			try {
				response = await fetch(LOG_ENDPOINT.concat("&key=", FCM_TRANSPORT_KEY), {
					method: "POST",
					body: JSON.stringify(logRequest)
				});
				if (response.ok || !response.ok && !isRetriableError(response)) break;
				if (!response.ok && isRetriableError(response)) throw new Error("a retriable Non-200 code is returned in fetch to Firelog endpoint. Retry");
			} catch (error) {
				if (retryCount === MAX_RETRIES) break;
			}
			let delayInMs;
			try {
				delayInMs = Number((await response.json()).nextRequestWaitMillis);
			} catch (e) {
				delayInMs = DEFAULT_BACKOFF_TIME_MS;
			}
			await new Promise((resolve) => setTimeout(resolve, delayInMs));
			retryCount++;
		} while (retryCount < MAX_RETRIES);
	}
	_processQueue(messaging, messaging.logEvents.length ? INITIAL_LOG_FLUSH_DELAY_MS : LOG_INTERVAL_IN_MS);
}
function isRetriableError(response) {
	const httpStatus = response.status;
	return httpStatus === 429 || httpStatus === 500 || httpStatus === 503 || httpStatus === 504;
}
async function stageLog(messaging, internalPayload) {
	createAndEnqueueLogEvent(messaging, createFcmEvent(internalPayload, await messaging.firebaseDependencies.installations.getId()), internalPayload.productId);
	startLoggingService(messaging);
}
function createFcmEvent(internalPayload, fid) {
	const fcmEvent = {};
	if (!!internalPayload.from) fcmEvent.project_number = internalPayload.from;
	if (!!internalPayload.fcmMessageId) fcmEvent.message_id = internalPayload.fcmMessageId;
	fcmEvent.instance_id = fid;
	if (!!internalPayload.notification) fcmEvent.message_type = MessageType$1.DISPLAY_NOTIFICATION.toString();
	else fcmEvent.message_type = MessageType$1.DATA_MESSAGE.toString();
	fcmEvent.sdk_platform = SDK_PLATFORM_WEB.toString();
	fcmEvent.package_name = self.origin.replace(/(^\w+:|^)\/\//, "");
	if (!!internalPayload.collapse_key) fcmEvent.collapse_key = internalPayload.collapse_key;
	fcmEvent.event = EVENT_MESSAGE_DELIVERED.toString();
	if (!!internalPayload.fcmOptions?.analytics_label) fcmEvent.analytics_label = internalPayload.fcmOptions?.analytics_label;
	return fcmEvent;
}
function createAndEnqueueLogEvent(messaging, fcmEvent, productId) {
	const logEvent = {};
	logEvent.event_time_ms = Math.floor(Date.now()).toString();
	logEvent.source_extension_json_proto3 = JSON.stringify({ messaging_client_event: fcmEvent });
	if (!!productId) logEvent.compliance_data = buildComplianceData(productId);
	messaging.logEvents.push(logEvent);
}
function buildComplianceData(productId) {
	return { privacy_context: { prequest: { origin_associated_product_id: productId } } };
}
function _createLogRequest(logEventQueue) {
	const logRequest = {};
	logRequest.log_source = FCM_LOG_SOURCE.toString();
	logRequest.log_event = logEventQueue;
	return logRequest;
}
function _mergeStrings(s1, s2) {
	const resultArray = [];
	for (let i = 0; i < s1.length; i++) {
		resultArray.push(s1.charAt(i));
		if (i < s2.length) resultArray.push(s2.charAt(i));
	}
	return resultArray.join("");
}
/**
* @license
* Copyright 2017 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
async function onSubChange(event, messaging) {
	if (!messaging.swRegistration) messaging.swRegistration = self.registration;
	const { newSubscription } = event;
	if (!newSubscription) {
		await revokeRegistrationInternal(messaging);
		return;
	}
	if (await dbGetFidRegistration(messaging.firebaseDependencies).catch(() => void 0)) {
		const fid = await refreshFidRegistrationIfStored(messaging).catch(() => {});
		if (fid) {
			const clientList = await getClientList();
			if (hasVisibleClients(clientList)) sendFidRegisteredToWindows(clientList, fid);
		}
		return;
	}
	const tokenDetails = await dbGet(messaging.firebaseDependencies);
	await revokeRegistrationInternal(messaging);
	messaging.vapidKey = tokenDetails?.subscriptionOptions?.vapidKey ?? DEFAULT_VAPID_KEY;
	await getTokenInternal(messaging);
}
async function onPush(event, messaging) {
	const internalPayload = getMessagePayloadInternal(event);
	if (!internalPayload) return;
	if (messaging.deliveryMetricsExportedToBigQueryEnabled) await stageLog(messaging, internalPayload);
	const clientList = await getClientList();
	if (hasVisibleClients(clientList)) return sendMessagePayloadInternalToWindows(clientList, internalPayload);
	if (!!internalPayload.notification) await showNotification(wrapInternalPayload(internalPayload));
	if (!messaging) return;
	if (!!messaging.onBackgroundMessageHandler) {
		const payload = externalizePayload(internalPayload);
		if (typeof messaging.onBackgroundMessageHandler === "function") await messaging.onBackgroundMessageHandler(payload);
		else messaging.onBackgroundMessageHandler.next(payload);
	}
}
async function onNotificationClick(event) {
	const internalPayload = event.notification?.data?.[FCM_MSG];
	if (!internalPayload) return;
	else if (event.action) return;
	event.stopImmediatePropagation();
	event.notification.close();
	const link = getLink(internalPayload);
	if (!link) return;
	const url = new URL(link, self.location.href);
	const originUrl = new URL(self.location.origin);
	if (url.host !== originUrl.host) return;
	let client = await getWindowClient(url);
	if (!client) {
		client = await self.clients.openWindow(link);
		await sleep(3e3);
	} else client = await client.focus();
	if (!client) return;
	internalPayload.messageType = MessageType.NOTIFICATION_CLICKED;
	internalPayload.isFirebaseMessaging = true;
	return client.postMessage(internalPayload);
}
function wrapInternalPayload(internalPayload) {
	const wrappedInternalPayload = { ...internalPayload.notification };
	wrappedInternalPayload.data = { [FCM_MSG]: internalPayload };
	return wrappedInternalPayload;
}
function getMessagePayloadInternal({ data }) {
	if (!data) return null;
	try {
		return data.json();
	} catch (err) {
		return null;
	}
}
/**
* @param url The URL to look for when focusing a client.
* @return Returns an existing window client or a newly opened WindowClient.
*/
async function getWindowClient(url) {
	const clientList = await getClientList();
	for (const client of clientList) {
		const clientUrl = new URL(client.url, self.location.href);
		if (url.host === clientUrl.host) return client;
	}
	return null;
}
/**
* @returns If there is currently a visible WindowClient, this method will resolve to true,
* otherwise false.
*/
function hasVisibleClients(clientList) {
	return clientList.some((client) => client.visibilityState === "visible" && !client.url.startsWith("chrome-extension://"));
}
function sendMessagePayloadInternalToWindows(clientList, internalPayload) {
	internalPayload.isFirebaseMessaging = true;
	internalPayload.messageType = MessageType.PUSH_RECEIVED;
	for (const client of clientList) client.postMessage(internalPayload);
}
function sendFidRegisteredToWindows(clientList, fid) {
	const payload = {
		isFirebaseMessaging: true,
		messageType: MessageType.FID_REGISTERED,
		fid
	};
	for (const client of clientList) client.postMessage(payload);
}
function getClientList() {
	return self.clients.matchAll({
		type: "window",
		includeUncontrolled: true
	});
}
function showNotification(notificationPayloadInternal) {
	const { actions } = notificationPayloadInternal;
	const { maxActions } = Notification;
	if (actions && maxActions && actions.length > maxActions) console.warn(`This browser only supports ${maxActions} actions. The remaining actions will not be displayed.`);
	return self.registration.showNotification(notificationPayloadInternal.title ?? "", notificationPayloadInternal);
}
function getLink(payload) {
	const link = payload.fcmOptions?.link ?? payload.notification?.click_action;
	if (link) return link;
	if (isConsoleMessage(payload.data)) return self.location.origin;
	else return null;
}
/**
* @license
* Copyright 2019 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
function extractAppConfig(app) {
	if (!app || !app.options) throw getMissingValueError("App Configuration Object");
	if (!app.name) throw getMissingValueError("App Name");
	const configKeys = [
		"projectId",
		"apiKey",
		"appId",
		"messagingSenderId"
	];
	const { options } = app;
	for (const keyName of configKeys) if (!options[keyName]) throw getMissingValueError(keyName);
	return {
		appName: app.name,
		projectId: options.projectId,
		apiKey: options.apiKey,
		appId: options.appId,
		senderId: options.messagingSenderId
	};
}
function getMissingValueError(valueName) {
	return ERROR_FACTORY.create("missing-app-config-values", { valueName });
}
/**
* @license
* Copyright 2020 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var MessagingService = class {
	constructor(app, installations, analyticsProvider) {
		this.deliveryMetricsExportedToBigQueryEnabled = false;
		this.onBackgroundMessageHandler = null;
		this.onMessageHandler = null;
		/** Observer for the event that the app instance is registered with FCM via Firebase Installation ID (FID). */
		this.onRegisteredHandler = null;
		/** Observer for the event that the app instance is unregistered from FCM (FID no longer active). */
		this.onUnregisteredHandler = null;
		/**
		* Serializes the FID get + compare + notify step so concurrent register() calls
		* do not race each other.
		*/
		this._registerNotifyChain = Promise.resolve();
		/** Unsubscribe from Installations `onIdChange` when messaging is deleted. */
		this._fidChangeUnsubscribe = null;
		this.logEvents = [];
		/**
		* Single source of truth for the logging loop lifecycle.
		*
		* `scheduled` holds the active timer id; `flushing` indicates an async dispatch
		* is in progress (prevents duplicate starts); `stopped` means idle.
		*/
		this.logQueue = { state: "stopped" };
		const appConfig = extractAppConfig(app);
		this.firebaseDependencies = {
			app,
			appConfig,
			installations,
			analyticsProvider
		};
	}
	_delete() {
		if (this._fidChangeUnsubscribe) {
			this._fidChangeUnsubscribe();
			this._fidChangeUnsubscribe = null;
		}
		if (this.logQueue.state === "scheduled") clearTimeout(this.logQueue.timerId);
		this.logQueue = { state: "stopped" };
		return Promise.resolve();
	}
};
/**
* @license
* Copyright 2020 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
var SwMessagingFactory = (container) => {
	const messaging = new MessagingService(container.getProvider("app").getImmediate(), container.getProvider("installations-internal").getImmediate(), container.getProvider("analytics-internal"));
	self.addEventListener("push", (e) => {
		e.waitUntil(onPush(e, messaging));
	});
	self.addEventListener("pushsubscriptionchange", (e) => {
		e.waitUntil(onSubChange(e, messaging));
	});
	self.addEventListener("notificationclick", (e) => {
		e.waitUntil(onNotificationClick(e));
	});
	return messaging;
};
/**
* The messaging instance registered in sw is named differently than that of in client. This is
* because both `registerMessagingInWindow` and `registerMessagingInSw` would be called in
* `messaging-compat` and component with the same name can only be registered once.
*/
function registerMessagingInSw() {
	_registerComponent(new Component("messaging-sw", SwMessagingFactory, "PUBLIC"));
}
/**
* @license
* Copyright 2020 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* Checks whether all required APIs exist within SW Context
* @returns a Promise that resolves to a boolean.
*
* @public
*/
async function isSwSupported() {
	return isIndexedDBAvailable() && await validateIndexedDBOpenable() && "PushManager" in self && "Notification" in self && ServiceWorkerRegistration.prototype.hasOwnProperty("showNotification") && PushSubscription.prototype.hasOwnProperty("getKey");
}
/**
* @license
* Copyright 2020 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
function onBackgroundMessage$1(messaging, nextOrObserver) {
	if (self.document !== void 0) throw ERROR_FACTORY.create("only-available-in-sw");
	messaging.onBackgroundMessageHandler = nextOrObserver;
	return () => {
		messaging.onBackgroundMessageHandler = null;
	};
}
/**
* @license
* Copyright 2020 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2026 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2020 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* @license
* Copyright 2017 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
/**
* Retrieves a Firebase Cloud Messaging instance.
*
* @returns The Firebase Cloud Messaging instance associated with the provided firebase app.
*
* @public
*/
function getMessagingInSw(app = getApp()) {
	isSwSupported().then((isSupported) => {
		if (!isSupported) throw ERROR_FACTORY.create("unsupported-browser");
	}, (_) => {
		throw ERROR_FACTORY.create("indexed-db-unsupported");
	});
	return _getProvider(getModularInstance(app), "messaging-sw").getImmediate();
}
/**
* Called when a message is received while the app is in the background. An app is considered to be
* in the background if no active window is displayed.
*
* @param messaging - The {@link Messaging} instance.
* @param nextOrObserver - This function, or observer object with `next` defined, is called when a
* message is received and the app is currently in the background.
*
* @returns To stop listening for messages execute this returned function.
*
* @public
*/
function onBackgroundMessage(messaging, nextOrObserver) {
	messaging = getModularInstance(messaging);
	return onBackgroundMessage$1(messaging, nextOrObserver);
}
/**
* @license
* Copyright 2017 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/
registerMessagingInSw();
var firebase_applet_config_default = {
	projectId: "hostelify-ddc5a",
	appId: "1:13605453608:web:880b48414d59f439d09a1d",
	apiKey: "AIzaSyD0ozXS75JldsVsRTvhnupDAPud3Jxz1_4",
	authDomain: "hostelify-ddc5a.firebaseapp.com",
	firestoreDatabaseId: "(default)",
	storageBucket: "hostelify-ddc5a.firebasestorage.app",
	messagingSenderId: "13605453608",
	measurementId: "G-F8XK9HFCES",
	oAuthClientId: "",
	recaptchaSiteKey: ""
};
// src/sw.ts
self.skipWaiting();
clientsClaim();
cleanupOutdatedCaches();
var precacheManifest = [{"revision":"f9b513f608ca30f7e753fb810c763866","url":"offline.html"},{"revision":"2db722108b5aa6158b0f4a3ea33d0084","url":"manifest.webmanifest"},{"revision":"0eaeb880b0efa118f31a336620d3e6c9","url":"index.html"},{"revision":"1b3b68f1a1004360fe6a5f7990acb4df","url":"images/developer-bait-ullah.png"},{"revision":"8d85155c48a6d52b2e5afa867a68c2d9","url":"icons/logo.png"},{"revision":"577b35a13dd4ff41d04afbeb8801b9b9","url":"icons/icon-maskable-512.png"},{"revision":"4605c70df51bfa9d8e83b56d52a6015d","url":"icons/icon-maskable-192.png"},{"revision":"43189d98d9b71ec7f848df3cdf0277c7","url":"icons/icon-512.png"},{"revision":"c3f219d9c0365405b0fee6bfebee5657","url":"icons/icon-192.png"},{"revision":"44dd2588b3370a66aaf684bfe47db603","url":"icons/favicon-32x32.png"},{"revision":"1e7e7129f91d6655759f328ac0ee34df","url":"icons/apple-touch-icon.png"},{"revision":null,"url":"assets/workbox-window.prod.es5-CzJxx9q2.js"},{"revision":null,"url":"assets/web-Dcyhbg9v.js"},{"revision":null,"url":"assets/web-DEs8Tngd.js"},{"revision":null,"url":"assets/web-DCjGVI6E.js"},{"revision":null,"url":"assets/web-CyStdKuP.js"},{"revision":null,"url":"assets/web-CdwEsSqx.js"},{"revision":null,"url":"assets/web-B4LyCs85.js"},{"revision":null,"url":"assets/index-Br6SU8nS.js"},{"revision":null,"url":"assets/index-BWWkhF-p.css"},{"revision":null,"url":"assets/aistudio/file_00000000f27c81fa80bf52c4bb289a29_4159692b.png"},{"revision":null,"url":"assets/aistudio/file_00000000780481f88f8d88ebf4844bdb_016a6594.png"},{"revision":null,"url":"assets/aistudio/file_000000005c148211b77361f4e743f7cb_0dc59086.png"},{"revision":"2db722108b5aa6158b0f4a3ea33d0084","url":"manifest.webmanifest"},{"revision":"f9b513f608ca30f7e753fb810c763866","url":"offline.html"},{"revision":"1e7e7129f91d6655759f328ac0ee34df","url":"icons/apple-touch-icon.png"},{"revision":"44dd2588b3370a66aaf684bfe47db603","url":"icons/favicon-32x32.png"},{"revision":"c3f219d9c0365405b0fee6bfebee5657","url":"icons/icon-192.png"},{"revision":"43189d98d9b71ec7f848df3cdf0277c7","url":"icons/icon-512.png"},{"revision":"4605c70df51bfa9d8e83b56d52a6015d","url":"icons/icon-maskable-192.png"},{"revision":"577b35a13dd4ff41d04afbeb8801b9b9","url":"icons/icon-maskable-512.png"},{"revision":"8d85155c48a6d52b2e5afa867a68c2d9","url":"icons/logo.png"}] || [];
precacheAndRoute(precacheManifest);
if (precacheManifest.some((entry) => {
	const url = typeof entry === "string" ? entry : entry.url;
	return url === "index.html" || url === "/index.html";
})) registerRoute(new NavigationRoute(createHandlerBoundToURL("/index.html"), { denylist: [/^\/api\//, /^\/__\//] }));
else registerRoute(({ request, url }) => request.mode === "navigate" && !url.pathname.startsWith("/api/") && !url.pathname.startsWith("/__/"), new NetworkFirst({ cacheName: "hostel-friend-pages" }));
registerRoute(({ url }) => url.pathname.startsWith("/api/"), new NetworkOnly());
registerRoute(({ url }) => /^(.*\.)?(firestore\.googleapis\.com|identitytoolkit\.googleapis\.com|securetoken\.googleapis\.com|firebasestorage\.googleapis\.com|firebaseio\.com|fcm\.googleapis\.com|fcmregistrations\.googleapis\.com)$/i.test(url.hostname), new NetworkOnly());
registerRoute(({ url }) => url.origin === "https://fonts.googleapis.com", new CacheFirst({
	cacheName: "google-fonts-cache",
	plugins: [new ExpirationPlugin({
		maxEntries: 10,
		maxAgeSeconds: 31536e3
	}), new CacheableResponsePlugin({ statuses: [0, 200] })]
}));
registerRoute(({ url }) => url.origin === "https://fonts.gstatic.com", new CacheFirst({
	cacheName: "gstatic-fonts-cache",
	plugins: [new ExpirationPlugin({
		maxEntries: 10,
		maxAgeSeconds: 31536e3
	}), new CacheableResponsePlugin({ statuses: [0, 200] })]
}));
self.addEventListener("message", (event) => {
	if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});
try {
	onBackgroundMessage(getMessagingInSw(initializeApp(firebase_applet_config_default)), (payload) => {
		if (payload.notification) return;
		const data = payload.data || {};
		const title = data.title || "Hostel Friend";
		const body = data.body || "You have a new notification.";
		const icon = data.icon || "/icons/icon-192.png";
		const badge = data.badge || "/icons/icon-192.png";
		const isMessage = data.type === "NEW_MESSAGE";
		const tag = data.tag || (isMessage && data.relatedConversationId ? `chat-${data.relatedConversationId}` : data.notificationId || `hf-${Date.now()}`);
		const renotify = data.renotify === "true" || isMessage;
		const parsedTs = data.timestamp ? Number(data.timestamp) : NaN;
		const options = {
			body,
			icon,
			badge,
			tag,
			renotify,
			vibrate: [
				200,
				100,
				200
			],
			timestamp: Number.isFinite(parsedTs) ? parsedTs : Date.now(),
			data
		};
		return self.registration.showNotification(title, options);
	});
} catch {}
self.addEventListener("notificationclick", (event) => {
	event.notification.close();
	const rawData = event.notification.data || {};
	const payloadData = rawData.FCM_MSG?.data || rawData;
	const rawActionUrl = typeof payloadData.actionUrl === "string" ? payloadData.actionUrl : "";
	const actionUrl = rawActionUrl.startsWith("/") ? rawActionUrl : "/?view=notifications";
	const targetUrl = new URL(actionUrl, self.location.origin).href;
	event.waitUntil((async () => {
		const clientsList = await self.clients.matchAll({
			type: "window",
			includeUncontrolled: true
		});
		for (const client of clientsList) if (client.url.startsWith(self.location.origin)) {
			const focused = await client.focus().catch(() => client);
			focused.postMessage({
				type: "HOSTEL_FRIEND_NOTIFICATION_CLICK",
				actionUrl,
				data: payloadData
			});
			return focused;
		}
		if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
	})());
});
