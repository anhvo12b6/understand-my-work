const cron = require('node-cron');
const { Op } = require('sequelize');
const { Notification, Task } = require('../models/index');

class NotificationService {
    constructor() {
        this.cronJob = null;
    }

    // Khởi động cron — gọi 1 lần khi app start
    start() {
        // Chạy mỗi phút: kiểm tra notification nào đến giờ gửi
        this.cronJob = cron.schedule('* * * * *', async () => {
            await this.checkAndSendPending();
        });
        console.log('[NotificationService] Cron job started — checking every minute');
    }

    stop() {
        if (this.cronJob) this.cronJob.stop();
    }

    // Lên lịch nhắc nhở khi tạo task mới
    async scheduleForTask(task) {
        if (!task.due_date) return;

        const dueDate  = new Date(task.due_date);
        const records  = [];

        // Nhắc trước 24 giờ
        const warnAt = new Date(dueDate.getTime() - 24 * 60 * 60 * 1000);
        if (warnAt > new Date()) {
            records.push({ task_id: task.id, type: 'due_soon', scheduled_at: warnAt });
        }

        // Nhắc đúng lúc hết hạn (overdue)
        if (dueDate > new Date()) {
            records.push({ task_id: task.id, type: 'overdue', scheduled_at: dueDate });
        }

        if (records.length > 0) {
            await Notification.bulkCreate(records);
        }
    }

    // Hủy tất cả notification của 1 task (khi task bị xóa / hoàn thành)
    async cancelForTask(taskId) {
        await Notification.destroy({
            where: { task_id: taskId, is_sent: false },
        });
    }

    // Kiểm tra và "gửi" các notification đến hạn
    async checkAndSendPending() {
        const pending = await Notification.findAll({
            where: {
                is_sent:      false,
                scheduled_at: { [Op.lte]: new Date() },
            },
            include: [{ model: Task, attributes: ['id', 'title', 'due_date'] }],
        });

        for (const notif of pending) {
            await this._send(notif);
            await notif.update({ is_sent: true, sent_at: new Date() });
        }
    }

    // Ghi log notification (client sẽ poll API để hiển thị)
    async _send(notif) {
        const task = notif.Task;
        const messages = {
            due_soon:        `Nhắc nhở: "${task.title}" sẽ hết hạn trong 24 giờ`,
            overdue:         `Quá hạn: "${task.title}" đã đến deadline!`,
            daily_reminder:  `Nhắc hàng ngày: "${task.title}" đang chờ xử lý`,
        };

        const message = messages[notif.type] || `Nhắc nhở task: ${task.title}`;
        console.log('[Notification]', message);

        // TODO: mở rộng — gửi email qua SendGrid, gửi Telegram bot, v.v.
    }

    // Lấy danh sách notification chưa đọc (dành cho API)
    async getUnread(userId) {
        return Notification.findAll({
            where: { is_sent: true },
            include: [{
                model: Task,
                where: { user_id: userId },
                attributes: ['id', 'title'],
            }],
            order: [['sent_at', 'DESC']],
            limit: 20,
        });
    }
}

module.exports = new NotificationService();
