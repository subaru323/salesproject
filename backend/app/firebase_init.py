import os
import json
import firebase_admin
from firebase_admin import credentials

_initialized = False


def init_firebase():
    global _initialized
    if _initialized:
        return

    service_account_json = os.getenv("FIREBASE_SERVICE_ACCOUNT_JSON")
    if service_account_json:
        cred = credentials.Certificate(json.loads(service_account_json))
    else:
        key_path = os.getenv("FIREBASE_SERVICE_ACCOUNT_KEY_PATH", "serviceAccountKey.json")
        cred = credentials.Certificate(key_path)

    firebase_admin.initialize_app(cred)
    _initialized = True
