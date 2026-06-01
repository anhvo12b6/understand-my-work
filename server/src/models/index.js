// src/models/index.js
// Nơi duy nhất khai báo associations — import file này ở mọi nơi

const sequelize = require('../config/database');
const User = require('./User');
const Project = require('./Project');
const Task = require('./Task');
const { AiAnalysis, Notification, Tag, TaskTag } = require('./others');

// ── User ↔ Project (1-N) ────────────────────────────────────
User.hasMany(Project, { foreignKey: 'user_id', onDelete: 'CASCADE' });
Project.belongsTo(User, { foreignKey: 'user_id' });

// ── User ↔ Task (1-N) ───────────────────────────────────────
User.hasMany(Task, { foreignKey: 'user_id', onDelete: 'CASCADE' });
Task.belongsTo(User, { foreignKey: 'user_id' });

// ── Project ↔ Task (1-N) ────────────────────────────────────
Project.hasMany(Task, { foreignKey: 'project_id', onDelete: 'SET NULL' });
Task.belongsTo(Project, { foreignKey: 'project_id', allowNull: true });

// ── Task ↔ AiAnalysis (1-1) ─────────────────────────────────
Task.hasOne(AiAnalysis, { foreignKey: 'task_id', onDelete: 'CASCADE' });
AiAnalysis.belongsTo(Task, { foreignKey: 'task_id' });

// ── Task ↔ Notification (1-N) ───────────────────────────────
Task.hasMany(Notification, { foreignKey: 'task_id', onDelete: 'CASCADE' });
Notification.belongsTo(Task, { foreignKey: 'task_id' });

// ── Task ↔ Tag (N-N qua TaskTag) ────────────────────────────
Task.belongsToMany(Tag, {
    through: TaskTag,
    foreignKey: 'task_id',
    otherKey: 'tag_id',
});
Tag.belongsToMany(Task, {
    through: TaskTag,
    foreignKey: 'tag_id',
    otherKey: 'task_id',
});

module.exports = {
    sequelize,
    User,
    Project,
    Task,
    AiAnalysis,
    Notification,
    Tag,
    TaskTag,
};
