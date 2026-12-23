"""commitment fee

Revision ID: 0003
Revises: 0002

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = '0003'
down_revision: Union[str, Sequence[str], None] = '0002'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

FEE_USE = "It's a small fee to show you're serious about finishing, not the price of the course."
EMPTY = sa.text("''")
# Server defaults fill in rows that already exist, so nobody already on the course owes anything
COLUMNS = {
    'settings': [
        sa.Column('fee_on', sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column('fee_student', sa.Integer(), nullable=False, server_default='1000'),
        sa.Column('fee_working', sa.Integer(), nullable=False, server_default='2500'),
        sa.Column('fee_days', sa.Integer(), nullable=False, server_default='5'),
        sa.Column('fee_use', sa.String(length=200), nullable=False, server_default=FEE_USE),
        sa.Column('bank_name', sa.String(length=80), nullable=False, server_default=EMPTY),
        sa.Column('account_number', sa.String(length=20), nullable=False, server_default=EMPTY),
        sa.Column('account_name', sa.String(length=120), nullable=False, server_default=EMPTY),
    ],
    'applications': [sa.Column('place_lapsed', sa.Boolean(), nullable=False, server_default=sa.false())],
    'learners': [
        sa.Column('fee_status', sa.String(length=20), nullable=False, server_default='none'),
        sa.Column('fee_amount', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('fee_due_on', sa.String(length=10), nullable=False, server_default=EMPTY),
        sa.Column('fee_payer', sa.String(length=120), nullable=False, server_default=EMPTY),
        sa.Column('fee_reason', sa.Text(), nullable=False, server_default=EMPTY),
        sa.Column('fee_updated_at', sa.DateTime(timezone=True), nullable=True),
    ],
}


def upgrade() -> None:
    """Upgrade schema."""
    for table, columns in COLUMNS.items():
        with op.batch_alter_table(table, schema=None) as batch_op:
            for column in columns:
                batch_op.add_column(column)


def downgrade() -> None:
    """Downgrade schema."""
    for table, columns in COLUMNS.items():
        with op.batch_alter_table(table, schema=None) as batch_op:
            for column in reversed(columns):
                batch_op.drop_column(column.name)
