"""labs agent and follow up

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-23 05:10:26.681795

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '0002'
down_revision: Union[str, Sequence[str], None] = '0001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Server defaults fill in rows that already exist
    op.create_table('job_runs',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('key', sa.String(length=60), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('key')
    )
    op.create_table('session_notes',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('week', sa.Integer(), nullable=False),
    sa.Column('recording_url', sa.String(length=500), nullable=False),
    sa.Column('summary', sa.Text(), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('week')
    )
    op.create_table('follow_ups',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('learner_id', sa.Integer(), nullable=False),
    sa.Column('agent_in_use', sa.String(length=20), nullable=False),
    sa.Column('outcome', sa.String(length=20), nullable=False),
    sa.Column('story', sa.Text(), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    sa.ForeignKeyConstraint(['learner_id'], ['learners.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('learner_id')
    )
    op.create_table('help_messages',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('learner_id', sa.Integer(), nullable=False),
    sa.Column('week', sa.Integer(), nullable=False),
    sa.Column('step_id', sa.String(length=40), nullable=False),
    sa.Column('question', sa.Text(), nullable=False),
    sa.Column('reply', sa.Text(), nullable=False),
    sa.Column('trace', sa.JSON(), nullable=False),
    sa.Column('for_team', sa.Boolean(), nullable=False),
    sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    sa.ForeignKeyConstraint(['learner_id'], ['learners.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    with op.batch_alter_table('help_messages', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_help_messages_learner_id'), ['learner_id'], unique=False)

    op.create_table('lab_code',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('learner_id', sa.Integer(), nullable=False),
    sa.Column('week', sa.Integer(), nullable=False),
    sa.Column('step_id', sa.String(length=40), nullable=False),
    sa.Column('draft', sa.Text(), nullable=False),
    sa.Column('passed_code', sa.Text(), nullable=False),
    sa.Column('fails', sa.Integer(), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    sa.ForeignKeyConstraint(['learner_id'], ['learners.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('learner_id', 'week', 'step_id')
    )
    with op.batch_alter_table('lab_code', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_lab_code_learner_id'), ['learner_id'], unique=False)

    op.create_table('learner_notes',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('learner_id', sa.Integer(), nullable=False),
    sa.Column('author', sa.String(length=120), nullable=False),
    sa.Column('text', sa.Text(), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    sa.ForeignKeyConstraint(['learner_id'], ['learners.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    with op.batch_alter_table('learner_notes', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_learner_notes_learner_id'), ['learner_id'], unique=False)

    op.create_table('recap_attempts',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('learner_id', sa.Integer(), nullable=False),
    sa.Column('week', sa.Integer(), nullable=False),
    sa.Column('score', sa.Integer(), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    sa.ForeignKeyConstraint(['learner_id'], ['learners.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('learner_id', 'week')
    )
    op.create_table('sent_emails',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('learner_id', sa.Integer(), nullable=False),
    sa.Column('kind', sa.String(length=40), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    sa.ForeignKeyConstraint(['learner_id'], ['learners.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('learner_id', 'kind')
    )
    with op.batch_alter_table('learners', schema=None) as batch_op:
        batch_op.add_column(sa.Column('theme', sa.String(length=20), nullable=False, server_default=sa.text("'shop'")))
        batch_op.add_column(sa.Column('agent_name', sa.String(length=40), nullable=False, server_default=sa.text("''")))
        batch_op.add_column(sa.Column('group_no', sa.Integer(), nullable=True))
        batch_op.add_column(sa.Column('contacted_at', sa.DateTime(timezone=True), nullable=True))
        batch_op.add_column(sa.Column('explained_at', sa.DateTime(timezone=True), nullable=True))
        batch_op.add_column(sa.Column('explanation_link', sa.String(length=500), nullable=False, server_default=sa.text("''")))

    with op.batch_alter_table('settings', schema=None) as batch_op:
        batch_op.add_column(sa.Column('explanation_required', sa.Boolean(), nullable=False, server_default=sa.true()))
        batch_op.add_column(sa.Column('block_paste', sa.Boolean(), nullable=False, server_default=sa.true()))
        batch_op.add_column(sa.Column('nudges_on', sa.Boolean(), nullable=False, server_default=sa.true()))
        batch_op.add_column(sa.Column('community_link', sa.String(length=500), nullable=False, server_default=sa.text("''")))



def downgrade() -> None:
    """Downgrade schema."""
    with op.batch_alter_table('settings', schema=None) as batch_op:
        batch_op.drop_column('community_link')
        batch_op.drop_column('nudges_on')
        batch_op.drop_column('block_paste')
        batch_op.drop_column('explanation_required')

    with op.batch_alter_table('learners', schema=None) as batch_op:
        batch_op.drop_column('explanation_link')
        batch_op.drop_column('explained_at')
        batch_op.drop_column('contacted_at')
        batch_op.drop_column('group_no')
        batch_op.drop_column('agent_name')
        batch_op.drop_column('theme')

    op.drop_table('sent_emails')
    op.drop_table('recap_attempts')
    with op.batch_alter_table('learner_notes', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_learner_notes_learner_id'))

    op.drop_table('learner_notes')
    with op.batch_alter_table('lab_code', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_lab_code_learner_id'))

    op.drop_table('lab_code')
    with op.batch_alter_table('help_messages', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_help_messages_learner_id'))

    op.drop_table('help_messages')
    op.drop_table('follow_ups')
    op.drop_table('session_notes')
    op.drop_table('job_runs')
