"""
🔥 SOC Threat Detection - BULLETPROOF MODEL
Handles nulls, errors, dirty data
"""

import argparse
import pickle
import warnings
from pathlib import Path
from dotenv import load_dotenv
import os

# load .env so TRAIN_CSV / OUT_PKL defaults come from consolidated .env
load_dotenv()

import pandas as pd
import numpy as np

from sklearn.model_selection import train_test_split, StratifiedKFold, RandomizedSearchCV
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.metrics import classification_report, balanced_accuracy_score

from imblearn.over_sampling import SMOTE
from xgboost import XGBClassifier


# ==============================
# SAFE FUNCTIONS
# ==============================
def safe_ip_to_int(ip):
    try:
        parts = str(ip).split(".")
        if len(parts) != 4:
            return 0
        return sum(int(p) for p in parts if p.isdigit())
    except:
        return 0


def safe_numeric(val):
    try:
        return float(val)
    except:
        return 0.0


# ==============================
# TRAIN FUNCTION
# ==============================
def train(csv_path, out_pkl):
    warnings.filterwarnings("ignore")

    print(f"📂 Loading: {csv_path}")

    # If CSV doesn't exist, create a dummy one for the demo
    if not os.path.exists(csv_path):
        print(f"⚠️ {csv_path} not found. Creating dummy training data...")
        dummy_data = {
            "protocol": ["tcp", "udp", "tcp", "icmp", "tcp", "udp", "tcp", "tcp"],
            "source port": [443, 53, 80, 0, 443, 123, 8080, 443],
            "destination port": [54321, 53, 80, 0, 443, 123, 80, 443],
            "source ip": ["192.168.1.1", "10.0.0.1", "172.16.0.1", "8.8.8.8", "192.168.1.2", "1.1.1.1", "10.0.0.2", "192.168.1.1"],
            "destination ip": ["10.0.0.5", "8.8.8.8", "192.168.1.10", "1.1.1.1", "10.0.0.5", "8.8.4.4", "172.16.0.5", "10.0.0.5"],
            "attack category": ["benign", "benign", "malicious", "benign", "benign", "benign", "suspicious", "benign"]
        }
        pd.DataFrame(dummy_data).to_csv(csv_path, index=False)

    try:
        df = pd.read_csv(csv_path)
    except Exception as e:
        raise SystemExit(f"❌ Error reading CSV: {e}")

    # ==============================
    # CLEAN COLUMN NAMES
    # ==============================
    df.columns = df.columns.str.strip().str.lower()

    # ==============================
    # DROP USELESS COLUMNS
    # ==============================
    drop_cols = [
        "attack name", "attack reference", ".", 
        "start time", "last time"
    ]
    df.drop(columns=[c for c in drop_cols if c in df.columns], inplace=True, errors='ignore')

    # ==============================
    # RENAME COLUMNS SAFELY
    # ==============================
    rename_map = {
        "protocol": "protocol",
        "source port": "src_port",
        "destination port": "dst_port",
        "source ip": "src_ip",
        "destination ip": "dst_ip",
        "attack category": "target"
    }

    df.rename(columns={k: v for k, v in rename_map.items() if k in df.columns}, inplace=True)

    required_cols = ["protocol", "src_port", "dst_port", "src_ip", "dst_ip", "target"]

    for col in required_cols:
        if col not in df.columns:
            raise SystemExit(f"❌ Missing required column: {col}")

    # ==============================
    # HANDLE NULL VALUES
    # ==============================
    df["protocol"] = df["protocol"].fillna("unknown")
    df["src_port"] = df["src_port"].fillna(0)
    df["dst_port"] = df["dst_port"].fillna(0)
    df["src_ip"] = df["src_ip"].fillna("0.0.0.0")
    df["dst_ip"] = df["dst_ip"].fillna("0.0.0.0")
    df["target"] = df["target"].fillna("unknown")

    # ==============================
    # FIX DATA TYPES
    # ==============================
    df["src_port"] = df["src_port"].apply(safe_numeric)
    df["dst_port"] = df["dst_port"].apply(safe_numeric)

    # ==============================
    # REMOVE INVALID ROWS
    # ==============================
    df = df[(df["src_port"] >= 0) & (df["dst_port"] >= 0)]

    # ==============================
    # FEATURE ENGINEERING
    # ==============================
    df["port_diff"] = abs(df["src_port"] - df["dst_port"])
    df["is_well_known"] = (df["dst_port"] < 1024).astype(int)

    df["src_ip"] = df["src_ip"].apply(safe_ip_to_int)
    df["dst_ip"] = df["dst_ip"].apply(safe_ip_to_int)

    FEATURES = [
        "protocol",
        "src_port",
        "dst_port",
        "port_diff",
        "is_well_known",
        "src_ip",
        "dst_ip"
    ]

    TARGET = "target"

    # ==============================
    # REMOVE DUPLICATES
    # ==============================
    df.drop_duplicates(inplace=True)

    # ==============================
    # ENCODING
    # ==============================
    le_protocol = LabelEncoder()
    df["protocol"] = le_protocol.fit_transform(df["protocol"].astype(str))

    le_target = LabelEncoder()
    df[TARGET] = le_target.fit_transform(df[TARGET].astype(str))

    # ==============================
    # FEATURES / LABEL
    # ==============================
    X = df[FEATURES].astype(float)
    y = df[TARGET]

    # ==============================
    # SCALING
    # ==============================
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    # ==============================
    # SPLIT
    # ==============================
    # Use a smaller test size if data is too small
    test_size = 0.2 if len(df) > 10 else 0.1
    X_train, X_test, y_train, y_test = train_test_split(
        X_scaled, y, test_size=test_size, stratify=y, random_state=42
    )

    # ==============================
    # HANDLE IMBALANCE
    # ==============================
    print("⚖️ Applying SMOTE...")
    # Only apply SMOTE if we have enough samples
    if len(df) > 10:
        smote = SMOTE(k_neighbors=min(5, len(y_train[y_train == y_train.value_counts().idxmin()]) - 1))
        X_train, y_train = smote.fit_resample(X_train, y_train)

    # ==============================
    # MODEL + TUNING
    # ==============================
    model = XGBClassifier(
        tree_method="hist",
        eval_metric="mlogloss",
        random_state=42
    )

    params = {
        "n_estimators": [100, 200],
        "learning_rate": [0.05, 0.1],
        "max_depth": [4, 6],
        "subsample": [0.8, 1],
        "colsample_bytree": [0.8, 1]
    }

    search = RandomizedSearchCV(
        model,
        params,
        n_iter=5,
        cv=StratifiedKFold(min(3, len(y_train.unique()))),
        scoring="balanced_accuracy",
        n_jobs=-1,
        verbose=1
    )

    search.fit(X_train, y_train)
    best_model = search.best_estimator_

    # ==============================
    # EVALUATION
    # ==============================
    y_pred = best_model.predict(X_test)

    print("📊 Balanced Accuracy:", balanced_accuracy_score(y_test, y_pred))
    print("📄 Classification Report:\n", classification_report(y_test, y_pred))

    # ==============================
    # SAVE MODEL
    # ==============================
    package = {
        "model": best_model,
        "scaler": scaler,
        "protocol_encoder": le_protocol,
        "target_encoder": le_target,
        "features": FEATURES
    }

    output_path = Path(out_pkl)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    with open(output_path, "wb") as f:
        pickle.dump(package, f)

    print(f"💾 Model saved at: {output_path.resolve()}")


# ==============================
# MAIN
# ==============================
if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--csv", required=False, help="Path to training CSV. Overrides TRAIN_CSV env.")
    parser.add_argument("--out", required=False, help="Output pickle path. Overrides OUT_PKL env.")

    args = parser.parse_args()

    csv_path = args.csv or os.getenv("TRAIN_CSV", "a.csv")
    out_pkl = args.out or os.getenv("OUT_PKL", "soc_model.pkl")

    train(csv_path, out_pkl)
