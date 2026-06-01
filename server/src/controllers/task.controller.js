const { Task, AiAnalysis, Tag, Project } = require('../models/index');
const geminiService       = require('../services/gemini.service');
const notificationService = require('../services/notification.service');

const taskController = {

    // GET /api/tasks
    async index(req, res) {
        try {
            const { status, priority, project_id } = req.query;
            const where = { user_id: req.user.id };

            if (status)     where.status     = status;
            if (priority)   where.priority   = priority;
            if (project_id) where.project_id = project_id;

            const tasks = await Task.findAll({
                where,
                include: [
                    { model: AiAnalysis, required: false },
                    { model: Tag,        through: { attributes: [] } },
                    { model: Project,    attributes: ['id', 'name', 'color'], required: false },
                ],
                order: [
                    ['due_date',   'ASC'],
                    ['created_at', 'DESC'],
                ],
            });

            // Thêm field isOverdue cho mỗi task
            const result = tasks.map(t => ({
                ...t.toJSON(),
                isOverdue: t.isOverdue(),
            }));

            res.json(result);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    },

    // GET /api/tasks/:id
    async show(req, res) {
        try {
            const task = await Task.findOne({
                where: { id: req.params.id, user_id: req.user.id },
                include: [
                    { model: AiAnalysis, required: false },
                    { model: Tag,        through: { attributes: [] } },
                    { model: Project,    attributes: ['id', 'name', 'color'], required: false },
                ],
            });
            if (!task) return res.status(404).json({ message: 'Không tìm thấy task' });

            res.json({ ...task.toJSON(), isOverdue: task.isOverdue() });
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    },

    // POST /api/tasks
    async store(req, res) {
        try {
            const { title, description, priority, due_date, project_id, tag_ids } = req.body;
            if (!title) return res.status(400).json({ message: 'Tiêu đề không được để trống' });

            // 1. Tạo task
            const task = await Task.create({
                user_id:     req.user.id,
                title,
                description: description || null,
                priority:    priority    || 'medium',
                due_date:    due_date    || null,
                project_id:  project_id  || null,
            });
            

            // 2. Gắn tags nếu có
            if (Array.isArray(tag_ids) && tag_ids.length > 0) {
                const tags = await Tag.findAll({ where: { id: tag_ids } });
                await task.setTags(tags);
            }

            // 3. Gọi Gemini phân tích (async — không block response)
            this._triggerAiAnalysis(task);

            // 4. Lên lịch notification
            await notificationService.scheduleForTask(task);

            // 5. Trả về task (chưa có AI analysis vì đang xử lý)
            const freshTask = await Task.findByPk(task.id, {
                include: [
                    { model: AiAnalysis, required: false },
                    { model: Tag, through: { attributes: [] } },
                ],
            });

            res.status(201).json(freshTask);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    },

    // PUT /api/tasks/:id
    async update(req, res) {
        try {
            const task = await Task.findOne({
                where: { id: req.params.id, user_id: req.user.id },
            });
            if (!task) return res.status(404).json({ message: 'Không tìm thấy task' });

            const { tag_ids, ...fields } = req.body;
            await task.update(fields);

            if (Array.isArray(tag_ids)) {
                const tags = await Tag.findAll({ where: { id: tag_ids } });
                await task.setTags(tags);
            }

            // Nếu due_date thay đổi, cập nhật lại notifications
            if (fields.due_date) {
                await notificationService.cancelForTask(task.id);
                await notificationService.scheduleForTask(task);
            }

            res.json(task);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    },

    // PATCH /api/tasks/:id/complete
    async complete(req, res) {
        try {
            const task = await Task.findOne({
                where: { id: req.params.id, user_id: req.user.id },
            });
            if (!task) return res.status(404).json({ message: 'Không tìm thấy task' });

            await task.update({ status: 'done', completed_at: new Date() });
            await notificationService.cancelForTask(task.id);

            res.json(task);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    },

    // DELETE /api/tasks/:id
    async destroy(req, res) {
        try {
            const task = await Task.findOne({
                where: { id: req.params.id, user_id: req.user.id },
            });
            if (!task) return res.status(404).json({ message: 'Không tìm thấy task' });

            await task.destroy(); // cascade xóa AI analysis + notifications
            res.status(204).send();
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    },

    // PUT /api/tasks/:id/ai-analysis
    async updateAiAnalysis(req, res) {
        try {
            const task = await Task.findOne({
                where: { id: req.params.id, user_id: req.user.id },
                include: [{ model: AiAnalysis }]
            });
            if (!task || !task.AiAnalysis) {
                return res.status(404).json({ message: 'Không tìm thấy AI phân tích cho task này' });
            }

            await task.AiAnalysis.update(req.body);
            res.json(task.AiAnalysis);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    },

    // GET /api/tasks/ai-report
    async aiReport(req, res) {
        try {
            const tasks = await Task.findAll({
                where: { user_id: req.user.id },
                include: [{ model: Project }]
            });
            const report = await geminiService.generatePerformanceReport(tasks);
            res.json(report);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    },

    // GET /api/tasks/ai-schedule
    async aiSchedule(req, res) {
        try {
            const tasks = await Task.findAll({
                where: {
                    user_id: req.user.id,
                    status: ['todo', 'in_progress']
                },
                include: [{ model: Project }, { model: AiAnalysis }]
            });
            const schedule = await geminiService.generateDailySchedule(tasks);
            res.json(schedule);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    },

    // Internal: gọi Gemini và lưu kết quả (chạy nền)
    async _triggerAiAnalysis(task) {
        try {
            const analysisData = await geminiService.analyzeTask(task);
            await AiAnalysis.create({ task_id: task.id, ...analysisData });
            console.log(`[AI] Analysis saved for task #${task.id}`);
        } catch (err) {
            console.error(`[AI] Failed for task #${task.id}:`, err.message);
        }
    },
};

module.exports = taskController;
