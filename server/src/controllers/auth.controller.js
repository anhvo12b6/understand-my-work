const { User } = require('../models/index');
const { generateToken } = require('../services/auth.service');

const authController = {
    async register(req, res) {
        try {
            const { username, email, password } = req.body;

            if (!username || !email || !password)
                return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin' });

            const exists = await User.findOne({ where: { email } });
            if (exists)
                return res.status(409).json({ message: 'Email đã được sử dụng' });

            const password_hash = await User.hashPassword(password);
            const user = await User.create({ username, email, password_hash });

            const token = generateToken(user);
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
            if (!user)
                return res.status(401).json({ message: 'Email hoặc mật khẩu sai' });

            const ok = await user.comparePassword(password);
            if (!ok)
                return res.status(401).json({ message: 'Email hoặc mật khẩu sai' });

            const token = generateToken(user);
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