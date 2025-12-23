"""add_active_days_to_habits

Revision ID: 283a76e37571
Revises: 001
Create Date: 2025-12-23 00:40:42.080343

"""
from alembic import op
import sqlalchemy as sa
import sqlmodel


# revision identifiers, used by Alembic.
revision = '283a76e37571'
down_revision = '001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add active_days column to habits table
    op.add_column('habits', sa.Column('active_days', sa.String(), nullable=True))


def downgrade() -> None:
    # Remove active_days column from habits table
    op.drop_column('habits', 'active_days')
