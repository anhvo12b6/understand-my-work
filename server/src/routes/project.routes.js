const express = require('express');
const router  = express.Router();
const authMiddleware = require('../middlewares/auth.middleware');
const { Project, Task } = require('../models/index');

// GET tất cả projects của user
router.get('/', authMiddleware, async (req, res) => {
    try {
        const projects = await Project.findAll({
            where: { user_id: req.user.id },
            order: [['created_at', 'DESC']],
        });
        res.json(projects);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST tạo project mới
router.post('/', authMiddleware, async (req, res) => {
    try {
        const { name, color } = req.body;
        if (!name) return res.status(400).json({ message: 'Tên project không được để trống' });

        const project = await Project.create({
            user_id: req.user.id,
            name,
            color: color || '#534AB7',
        });
        res.status(201).json(project);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PUT cập nhật project
router.put('/:id', authMiddleware, async (req, res) => {
    try {
        const project = await Project.findOne({
            where: { id: req.params.id, user_id: req.user.id },
        });
        if (!project) return res.status(404).json({ message: 'Không tìm thấy project' });

        await project.update(req.body);
        res.json(project);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// DELETE xóa project
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        const project = await Project.findOne({
            where: { id: req.params.id, user_id: req.user.id },
        });
        if (!project) return res.status(404).json({ message: 'Không tìm thấy project' });

        await project.destroy();
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;