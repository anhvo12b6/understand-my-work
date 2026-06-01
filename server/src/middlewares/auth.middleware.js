const { User } = require('../models/index');
const authService = require('../services/auth.service');

const authMiddleware = async (req, res, next) => {
    try {
        const header = req.headers.authorization;
        if (!header || !header.startsWith('Bearer ')) {
            return res.status(401).json({ message: 'Thiếu token xác thực' });
        }

        const token = header.split(' ')[1];
        const payload = authService.verifyToken(token);

        const user = await User.findByPk(payload.id, {
            attributes: { exclude: ['password_hash'] },
        });
        if (!user) return res.status(401).json({ message: 'User không tồn tại' });

        req.user = user;
        next();
    } catch (err) {
        return res.status(401).json({ message: 'Token không hợp lệ hoặc hết hạn' });
    }
};

module.exports = authMiddleware;