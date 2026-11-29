import sqlite3
import json
from datetime import datetime
from typing import Any, Dict, List, Optional
from app.config import STORAGE_DIR

DB_PATH = STORAGE_DIR / "datainsight.db"

def get_db_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Datasets metadata table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS datasets (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        source_type TEXT NOT NULL,
        original_filename TEXT,
        row_count INTEGER,
        column_count INTEGER,
        file_size_bytes INTEGER,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        metadata_json TEXT
    )
    """)
    
    # Transformation history table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS cleaning_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        dataset_id TEXT NOT NULL,
        step_number INTEGER NOT NULL,
        action_type TEXT NOT NULL,
        description TEXT NOT NULL,
        details_json TEXT,
        timestamp TEXT NOT NULL,
        FOREIGN KEY (dataset_id) REFERENCES datasets(id) ON DELETE CASCADE
    )
    """)
    
    # Hypothesis test results history table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS hypothesis_history (
        id TEXT PRIMARY KEY,
        dataset_id TEXT NOT NULL,
        hypothesis_title TEXT,
        test_name TEXT NOT NULL,
        variables TEXT NOT NULL,
        test_statistic REAL,
        p_value REAL,
        alpha REAL,
        decision TEXT,
        conclusion TEXT,
        details_json TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (dataset_id) REFERENCES datasets(id) ON DELETE CASCADE
    )
    """)
    
    # Trained models metadata table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS trained_models (
        id TEXT PRIMARY KEY,
        dataset_id TEXT NOT NULL,
        model_name TEXT NOT NULL,
        task_type TEXT NOT NULL,
        target_column TEXT,
        feature_columns TEXT NOT NULL,
        metrics_json TEXT NOT NULL,
        hyperparameters_json TEXT,
        artifact_path TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (dataset_id) REFERENCES datasets(id) ON DELETE CASCADE
    )
    """)
    
    # Generated reports table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS generated_reports (
        id TEXT PRIMARY KEY,
        dataset_id TEXT NOT NULL,
        title TEXT NOT NULL,
        format TEXT NOT NULL,
        file_path TEXT NOT NULL,
        sections_json TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (dataset_id) REFERENCES datasets(id) ON DELETE CASCADE
    )
    """)
    
    conn.commit()
    conn.close()

# Initialize tables on import
init_db()
