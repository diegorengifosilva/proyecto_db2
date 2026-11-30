"""
=============================================================================
SISTEMA DE E-COMMERCE / MARKETPLACE PERUANO - BASE DE DATOS II
Módulo de Configuración de Bases de Datos Relacionales y NoSQL
=============================================================================
"""

import os
from typing import Dict, Any
from dotenv import load_dotenv

# Carga de variables de entorno desde .env si existe
load_dotenv()


class DatabaseConfig:
    """
    Configuraciones centralizadas para los motores relacionales (MySQL y PostgreSQL)
    y el motor NoSQL orientado a documentos (MongoDB).
    """

    # --- CONFIGURACIÓN MYSQL (Unidad 1 - Relacional) ---
    MYSQL_HOST: str = os.getenv("MYSQL_HOST", "127.0.0.1")
    MYSQL_PORT: int = int(os.getenv("MYSQL_PORT", "3306"))
    MYSQL_USER: str = os.getenv("MYSQL_USER", "root")
    MYSQL_PASSWORD: str = os.getenv("MYSQL_PASSWORD", "270509")
    MYSQL_DATABASE: str = os.getenv("MYSQL_DATABASE", "marketplace_peru_db")

    # --- CONFIGURACIÓN POSTGRESQL (Unidad 1 - Relacional) ---
    POSTGRES_HOST: str = os.getenv("POSTGRES_HOST", "127.0.0.1")
    POSTGRES_PORT: int = int(os.getenv("POSTGRES_PORT", "5432"))
    POSTGRES_USER: str = os.getenv("POSTGRES_USER", "postgres")
    POSTGRES_PASSWORD: str = os.getenv("POSTGRES_PASSWORD", "270509")
    POSTGRES_DATABASE: str = os.getenv("POSTGRES_DATABASE", "marketplace_peru_db")

    # --- CONFIGURACIÓN MONGODB (Unidad 3 - NoSQL Orientado a Documentos) ---
    MONGO_URI: str = os.getenv("MONGO_URI", "mongodb://127.0.0.1:27017/")
    MONGO_DATABASE: str = os.getenv("MONGO_DATABASE", "marketplace_peru_nosql")
    MONGO_TIMEOUT_MS: int = int(os.getenv("MONGO_TIMEOUT_MS", "2000"))

    # Motor relacional activo por defecto ('mysql' o 'postgresql')
    DEFAULT_RELATIONAL_ENGINE: str = os.getenv("DEFAULT_RELATIONAL_ENGINE", "mysql").lower()

    @classmethod
    def get_mysql_dict(cls) -> Dict[str, Any]:
        return {
            "host": cls.MYSQL_HOST,
            "port": cls.MYSQL_PORT,
            "user": cls.MYSQL_USER,
            "password": cls.MYSQL_PASSWORD,
            "database": cls.MYSQL_DATABASE,
        }

    @classmethod
    def get_postgres_dict(cls) -> Dict[str, Any]:
        return {
            "host": cls.POSTGRES_HOST,
            "port": cls.POSTGRES_PORT,
            "user": cls.POSTGRES_USER,
            "password": cls.POSTGRES_PASSWORD,
            "dbname": cls.POSTGRES_DATABASE,
        }

