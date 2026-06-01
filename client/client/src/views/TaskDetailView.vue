<template>
    <div class="layout">
        <!-- Sidebar -->
        <aside class="sidebar">
            <div class="logo">🧠 Understand My Work</div>
            <nav>
                <router-link to="/dashboard" class="nav-item">
                    ← Quay lại Dashboard
                </router-link>
            </nav>
            <div class="user-info">
                <span>👤 {{ authStore.user?.username }}</span>
                <button @click="handleLogout">Đăng xuất</button>
            </div>
        </aside>

        <!-- Main -->
        <main class="main">
            <div v-if="loading" class="loading">Đang tải...</div>

            <div v-else-if="task" class="content">
                <!-- Task header -->
                <div class="task-header">
                    <div class="task-title-row">
                        <input
                            type="checkbox"
                            :checked="task.status === 'done'"
                            @change="handleComplete"
                        />
                        <h1 :class="{ done: task.status === 'done' }">
                            {{ task.title }}
                        </h1>
                    </div>

                    <div class="task-badges">
                        <span :class="['priority-badge', task.priority]">
                            {{ priorityLabel[task.priority] }}
                        </span>
                        <span :class="['status-badge', task.status]">
                            {{ statusLabel[task.status] }}
                        </span>
                        <span v-if="task.due_date" :class="['due', { overdue: isOverdue }]">
                            📅 {{ formatDate(task.due_date) }}
                        </span>
                    </div>

                    <p v-if="task.description" class="description">
                        {{ task.description }}
                    </p>
                </div>

                <div class="panels">
                    <!-- AI Analysis panel -->
                    <div class="panel ai-panel">
                        <div class="panel-title">✨ AI Phân tích & Gợi ý</div>

                        <!-- Đang chờ AI -->
                        <div v-if="!task.AiAnalysis && !aiLoading" class="ai-pending">
                            <p>⏳ AI đang phân tích công việc này...</p>
                            <button @click="pollAnalysis">Kiểm tra lại</button>
                        </div>

                        <div v-if="aiLoading" class="ai-pending">
                            <p>🔄 Đang tải phân tích...</p>
                        </div>

                        <!-- Có kết quả AI -->
                        <div v-if="task.AiAnalysis">
                            <div class="ai-summary">
                                {{ task.AiAnalysis.summary }}
                            </div>

                            <div class="ai-section">
                                <div class="ai-section-title">📋 Các bước thực hiện</div>
                                <div
                                    v-for="(step, i) in parseJson(task.AiAnalysis.steps_json)"
                                    :key="i"
                                    class="ai-step"
                                >
                                    <span class="step-num">{{ i + 1 }}</span>
                                    <span>{{ step }}</span>
                                </div>
                            </div>

                            <div class="ai-section" v-if="parseJson(task.AiAnalysis.risks_json).length">
                                <div class="ai-section-title">⚠️ Rủi ro cần lưu ý</div>
                                <div
                                    v-for="(risk, i) in parseJson(task.AiAnalysis.risks_json)"
                                    :key="i"
                                    class="ai-risk"
                                >
                                    {{ risk }}
                                </div>
                            </div>

                            <div class="ai-section" v-if="task.AiAnalysis.tips">
                                <div class="ai-section-title">💡 Lời khuyên</div>
                                <p class="ai-tips">{{ task.AiAnalysis.tips }}</p>
                            </div>

                            <div class="ai-section" v-if="task.AiAnalysis.estimated_hours">
                                <div class="ai-section-title">⏱ Thời gian ước tính</div>
                                <p class="ai-tips">{{ task.AiAnalysis.estimated_hours }} giờ</p>
                            </div>
                        </div>
                    </div>

                    <!-- Task info panel -->
                    <div class="panel info-panel">
                        <div class="panel-title">📌 Thông tin</div>

                        <div class="info-row">
                            <span class="info-label">Trạng thái</span>
                            <select v-model="task.status" @change="handleStatusChange">
                                <option value="todo">Cần làm</option>
                                <option value="in_progress">Đang làm</option>
                                <option value="done">Hoàn thành</option>
                            </select>
                        </div>

                        <div class="info-row">
                            <span class="info-label">Độ ưu tiên</span>
                            <span :class="['priority-badge', task.priority]">
                                {{ priorityLabel[task.priority] }}
                            </span>
                        </div>

                        <div class="info-row" v-if="task.due_date">
                            <span class="info-label">Deadline</span>
                            <span :class="{ overdue: isOverdue }">
                                {{ formatDate(task.due_date) }}
                            </span>
                        </div>

                        <div class="info-row">
                            <span class="info-label">Tạo lúc</span>
                            <span>{{ formatDate(task.created_at) }}</span>
                        </div>

                        <button class="btn-delete" @click="handleDelete">
                            🗑 Xóa task
                        </button>
                    </div>
                </div>
            </div>
        </main>
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth.store';
import { useTaskStore } from '../stores/task.store';
import { taskAPI } from '../api/index';

const route     = useRoute();
const router    = useRouter();
const authStore = useAuthStore();
const taskStore = useTaskStore();

const task      = ref(null);
const loading   = ref(true);
const aiLoading = ref(false);

const priorityLabel = {
    low: '🟢 Thấp', medium: '🟡 Trung bình',
    high: '🟠 Cao', urgent: '🔴 Khẩn cấp',
};
const statusLabel = {
    todo: 'Cần làm', in_progress: 'Đang làm', done: 'Hoàn thành',
};

const isOverdue = computed(() => {
    if (!task.value?.due_date || task.value?.status === 'done') return false;
    return new Date() > new Date(task.value.due_date);
});

const formatDate = (date) => new Date(date).toLocaleDateString('vi-VN');

const parseJson = (jsonStr) => {
    try { return JSON.parse(jsonStr); } catch { return []; }
};

const fetchTask = async () => {
    loading.value = true;
    const res = await taskAPI.getOne(route.params.id);
    task.value = res.data;
    loading.value = false;
};

// Poll lại API sau 5 giây để lấy AI analysis
const pollAnalysis = async () => {
    aiLoading.value = true;
    const res = await taskAPI.getOne(route.params.id);
    task.value = res.data;
    aiLoading.value = false;
};

const handleComplete = async () => {
    await taskStore.complete(task.value.id);
    task.value.status = 'done';
};

const handleStatusChange = async () => {
    await taskAPI.update(task.value.id, { status: task.value.status });
};

const handleDelete = async () => {
    if (!confirm('Bạn có chắc muốn xóa task này?')) return;
    await taskStore.delete(task.value.id);
    router.push('/dashboard');
};

const handleLogout = () => {
    authStore.logout();
    router.push('/login');
};

onMounted(async () => {
    await fetchTask();

    // Nếu chưa có AI analysis thì tự động poll sau 5 giây
    if (!task.value?.AiAnalysis) {
        setTimeout(pollAnalysis, 5000);
    }
});
</script>

<style scoped>
.layout { display: flex; min-height: 100vh; background: #f5f5f5; }
.sidebar {
    width: 220px; background: white;
    border-right: 1px solid #eee;
    padding: 20px; display: flex;
    flex-direction: column; gap: 24px;
}
.logo { font-size: 15px; font-weight: 600; }
.nav-item {
    display: block; padding: 8px 12px;
    border-radius: 8px; text-decoration: none;
    color: #534AB7; font-size: 14px;
}
.user-info { margin-top: auto; font-size: 13px; color: #666; }
.user-info button {
    margin-top: 8px; width: 100%; padding: 8px;
    background: #f5f5f5; border: none;
    border-radius: 8px; cursor: pointer; font-size: 13px;
}

.main { flex: 1; padding: 24px; }
.loading { text-align: center; color: #888; padding: 60px; }

.task-header {
    background: white; border-radius: 12px;
    padding: 24px; margin-bottom: 16px;
}
.task-title-row { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.task-title-row h1 { font-size: 22px; }
.task-title-row h1.done { text-decoration: line-through; color: #aaa; }
.task-badges { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
.description { color: #666; font-size: 14px; line-height: 1.6; }

.panels { display: grid; grid-template-columns: 1fr 280px; gap: 16px; }

.panel {
    background: white; border-radius: 12px; padding: 20px;
}
.panel-title { font-size: 15px; font-weight: 600; margin-bottom: 16px; }

.ai-pending { text-align: center; color: #888; padding: 20px; }
.ai-pending button {
    margin-top: 10px; padding: 8px 16px;
    background: #EEEDFE; color: #534AB7;
    border: none; border-radius: 8px; cursor: pointer;
}
.ai-summary {
    font-size: 14px; color: #444; line-height: 1.6;
    background: #EEEDFE; border-radius: 8px;
    padding: 12px; margin-bottom: 16px;
}
.ai-section { margin-bottom: 16px; }
.ai-section-title { font-size: 13px; font-weight: 600; color: #555; margin-bottom: 8px; }
.ai-step {
    display: flex; gap: 10px; align-items: flex-start;
    margin-bottom: 8px; font-size: 13px; color: #444;
}
.step-num {
    width: 22px; height: 22px; background: #534AB7;
    color: white; border-radius: 50%; font-size: 11px;
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
}
.ai-risk {
    font-size: 13px; color: #993C1D;
    background: #FAECE7; border-radius: 6px;
    padding: 6px 10px; margin-bottom: 6px;
}
.ai-tips { font-size: 13px; color: #444; line-height: 1.6; }

.info-row {
    display: flex; justify-content: space-between;
    align-items: center; padding: 10px 0;
    border-bottom: 1px solid #f0f0f0; font-size: 13px;
}
.info-label { color: #888; }
.overdue { color: #e24b4a; }

select {
    padding: 4px 8px; border: 1px solid #ddd;
    border-radius: 6px; font-size: 13px; outline: none;
}

.priority-badge, .status-badge {
    font-size: 12px; padding: 3px 10px;
    border-radius: 20px; background: #f5f5f5;
}
.priority-badge.urgent { background: #FAECE7; color: #712B13; }
.priority-badge.high   { background: #FAEEDA; color: #633806; }
.priority-badge.medium { background: #EEEDFE; color: #3C3489; }
.priority-badge.low    { background: #EAF3DE; color: #27500A; }
.due { font-size: 13px; color: #888; }

.btn-delete {
    width: 100%; margin-top: 20px; padding: 10px;
    background: #fff0f0; color: #e24b4a;
    border: 1px solid #fdd; border-radius: 8px;
    cursor: pointer; font-size: 13px;
}
</style>