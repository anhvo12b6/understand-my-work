// src/controllers/auth.controller.js
const { User }        = require('../models/index');
const { authService } = require('../services/auth.service');

const authController = {
    async register(req, res) {
        try {
            const { username, email, password } = req.body;
            if (!username || !email || !password)
                return res.status(400).json({ message: 'Thiếu thông tin đăng ký' });

            const exists = await User.findOne({ where: { email } });
            if (exists) return res.status(409).json({ message: 'Email đã được sử dụng' });

            const password_hash = await User.hashPassword(password);
            const user = await User.create({ username, email, password_hash });

            const token = authService.generateToken(user);
            res.status(201).json({
                token,
                user: { id: user.id, username: user.username, email: user.email },
            });
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    },

    async login(req, res) {
        try {
            const { email, password } = req.body;
            const user = await User.findOne({ where: { email } });
            if (!user) return res.status(401).json({ message: 'Email hoặc mật khẩu sai' });

            const ok = await user.comparePassword(password);
            if (!ok)  return res.status(401).json({ message: 'Email hoặc mật khẩu sai' });

            const token = authService.generateToken(user);
            res.json({
                token,
                user: { id: user.id, username: user.username, email: user.email },
            });
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    },

    me(req, res) {
        res.json({ user: req.user });
    },
};

module.exports = authController;


// ─────────────────────────────────────────────────────────────
// src/controllers/project.controller.js
const { Project, Task } = require('../models/index');

const projectController = {
    async index(req, res) {
        const projects = await Project.findAll({
            where: { user_id: req.user.id },
            order: [['created_at', 'DESC']],
        });
        res.json(projects);
    },

    async store(req, res) {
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
    },

    async update(req, res) {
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
    },

    async destroy(req, res) {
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
    },
};

module.exports = { authController, projectController };
