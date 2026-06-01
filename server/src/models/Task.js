const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Task = sequelize.define('Task', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    project_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    title: {
        type: DataTypes.STRING(500),
        allowNull: false,
        validate: { notEmpty: true },
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true,
    },
    status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'todo',
        validate: {
            isIn: [['todo', 'in_progress', 'done']],
        },
    },
    priority: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'medium',
        validate: {
            isIn: [['low', 'medium', 'high', 'urgent']],
        },
    },
    due_date: {
        type: DataTypes.DATE,
        allowNull: true,
    },
    focus_duration: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
    },
    completed_at: {
        type: DataTypes.DATE,
        allowNull: true,
    },
    created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
    },
}, {
    tableName: 'tasks',
    timestamps: false,
});

// Helper: kiểm tra task có quá hạn không
Task.prototype.isOverdue = function () {
    if (!this.due_date || this.status === 'done') return false;
    return new Date() > new Date(this.due_date);
};

module.exports = Task;
