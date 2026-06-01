const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// ── AiAnalysis ──────────────────────────────────────────────
const AiAnalysis = sequelize.define('AiAnalysis', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    task_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true,               // đảm bảo quan hệ 1-1
    },
    summary: {
        type: DataTypes.TEXT,
        allowNull: false,
    },
    steps_json: {
        type: DataTypes.TEXT,
        allowNull: false,
        // getter/setter tự parse JSON
        get() {
            const raw = this.getDataValue('steps_json');
            try { return JSON.parse(raw); } catch { return []; }
        },
        set(val) {
            this.setDataValue('steps_json', JSON.stringify(val));
        },
    },
    estimated_hours: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    risks_json: {
        type: DataTypes.TEXT,
        allowNull: true,
        get() {
            const raw = this.getDataValue('risks_json');
            try { return JSON.parse(raw); } catch { return []; }
        },
        set(val) {
            this.setDataValue('risks_json', JSON.stringify(val));
        },
    },
    tips: {
        type: DataTypes.TEXT,
        allowNull: true,
    },
    resources_json: {
        type: DataTypes.TEXT,
        allowNull: true,
        get() {
            const raw = this.getDataValue('resources_json');
            try { return JSON.parse(raw); } catch { return []; }
        },
        set(val) {
            this.setDataValue('resources_json', JSON.stringify(val));
        },
    },
    subtasks_json: {
        type: DataTypes.TEXT,
        allowNull: true,
        get() {
            const raw = this.getDataValue('subtasks_json');
            try { return JSON.parse(raw); } catch { return []; }
        },
        set(val) {
            this.setDataValue('subtasks_json', JSON.stringify(val));
        },
    },
    created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
    },
}, {
    tableName: 'ai_analyses',
    timestamps: false,
});

// ── Notification ────────────────────────────────────────────
const Notification = sequelize.define('Notification', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    task_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    type: {
        type: DataTypes.STRING(30),
        allowNull: false,
        validate: {
            isIn: [['due_soon', 'overdue', 'daily_reminder']],
        },
    },
    scheduled_at: {
        type: DataTypes.DATE,
        allowNull: false,
    },
    is_sent: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
    },
    sent_at: {
        type: DataTypes.DATE,
        allowNull: true,
    },
}, {
    tableName: 'notifications',
    timestamps: false,
});

// ── Tag ─────────────────────────────────────────────────────
const Tag = sequelize.define('Tag', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    name: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
    },
    color: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: '#888780',
    },
}, {
    tableName: 'tags',
    timestamps: false,
});

// ── TaskTag (junction) ───────────────────────────────────────
const TaskTag = sequelize.define('TaskTag', {
    task_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
    },
    tag_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
    },
}, {
    tableName: 'task_tags',
    timestamps: false,
});

module.exports = { AiAnalysis, Notification, Tag, TaskTag };
