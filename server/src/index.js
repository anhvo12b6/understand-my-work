require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const { sequelize }       = require('./models/index');
const authRoutes          = require('./routes/auth.routes');
const taskRoutes          = require('./routes/task.routes');
const notificationRoutes  = require('./routes/notification.routes'); // thêm dòng này
const notificationService = require('./services/notification.service');
const projectRoutes       = require('./routes/project.routes'); 

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use('/api/auth',          authRoutes);
app.use('/api/tasks',         taskRoutes);
app.use('/api/notifications', notificationRoutes); // thêm dòng này
app.use('/api/projects',      projectRoutes);

app.get('/health', (req, res) => res.json({ status: 'ok' }));

async function start() {
    try {
        await sequelize.authenticate();
        console.log('Kết nối PostgreSQL thành công!');

        await sequelize.sync({ alter: true });
        console.log('Sync models xong!');

        notificationService.start(); // chuyển vào đây

        app.listen(PORT, () => {
            console.log(`Server đang chạy tại http://localhost:${PORT}`);
        });
    } catch (err) {
        console.error('[Server] Khởi động thất bại:', err.message);
    }
}

start();