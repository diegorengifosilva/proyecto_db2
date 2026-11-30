"""
Database package for Peruvian E-commerce Marketplace (Base de Datos II).
"""

from .config import DatabaseConfig
from .relational_adapters import (
    RelationalDatabaseInterface,
    PostgreSQLAdapter,
    MySQLAdapter,
)
from .nosql_repository import MongoCatalogRepository

__all__ = [
    "DatabaseConfig",
    "RelationalDatabaseInterface",
    "PostgreSQLAdapter",
    "MySQLAdapter",
    "MongoCatalogRepository",
]

