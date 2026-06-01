<template>
    <div class="app">
        <!-- Sidebar -->
        <aside class="sidebar">
            <div class="brand">
                <span class="brand-icon">⬡</span>
                <span class="brand-name">Understand<br>My Work</span>
            </div>

            <div class="nav-section">
                <div class="nav-label">Tổng quan</div>
                <button :class="['nav-item', { active: activeFilter === 'all' && !activeProject }]" @click="selectFilter('all')">
                    <span class="nav-icon">▦</span> Tất cả task
                    <span class="nav-count">{{ taskStore.tasks.length }}</span>
                </button>
                <button :class="['nav-item', { active: activeFilter === 'todo' && !activeProject }]" @click="selectFilter('todo')">
                    <span class="nav-icon">○</span> Hôm nay
                    <span v-if="taskStore.todoTasks.length" class="nav-count red">{{ taskStore.todoTasks.length }}</span>
                </button>
                <button :class="['nav-item', { active: activeFilter === 'in_progress' && !activeProject }]" @click="selectFilter('in_progress')">
                    <span class="nav-icon">◑</span> Đang làm
                </button>
                <button :class="['nav-item', { active: activeFilter === 'done' && !activeProject }]" @click="selectFilter('done')">
                    <span class="nav-icon">●</span> Hoàn thành
                </button>

                <!-- Projects -->
                <div class="nav-label" style="margin-top: 24px">Dự án</div>
                <div class="project-list-nav">
                    <div
                        v-for="project in projectStore.projects"
                        :key="project.id"
                        :class="['nav-item project-item', { active: activeProject === project.id }]"
                        @click="filterByProject(project.id)"
                    >
                        <span class="project-dot" :style="{ background: project.color }"></span>
                        <span class="project-name-text">{{ project.name }}</span>
                        <button class="btn-delete-project" @click.stop="handleDeleteProject(project.id)" title="Xóa dự án">✕</button>
                    </div>
                    <button class="nav-item add-project" @click="showProjectModal = true">
                        <span class="add-icon">+</span> Thêm project
                    </button>

                    <button class="nav-item btn-ai-report" @click="openAiReport">
                        <span class="nav-icon">📊</span> Báo cáo năng suất AI
                    </button>
                </div>
            </div>

            <div class="sidebar-footer">
                <div class="user-chip">
                    <div class="avatar">{{ initials }}</div>
                    <div class="user-details">
                        <div class="user-name">{{ authStore.user?.username }}</div>
                        <div class="user-email">{{ authStore.user?.email }}</div>
                    </div>
                </div>
                <button class="logout-btn" @click="handleLogout">↩ Đăng xuất</button>
            </div>
        </aside>

        <!-- Task list -->
        <section class="task-section">
            <div class="section-header">
                <div>
                    <h1 class="section-title">{{ filterTitle }}</h1>
                    <p class="section-sub">{{ filteredTasks.length }} công việc</p>
                </div>
                <div style="display: flex; gap: 10px;">
                    <button class="btn-schedule" @click="openAiSchedule" title="AI tự động sắp xếp khung giờ làm việc cho hôm nay">
                        <span>📅</span> Tối ưu lịch trình
                    </button>
                    <button class="btn-create" @click="showModal = true">
                        <span>+</span> Task mới
                    </button>
                </div>
            </div>

            <!-- Progress Bar -->
            <div v-if="filteredTasks.length > 0" class="progress-container">
                <div class="progress-header">
                    <span class="progress-title">Tiến độ hoàn thành</span>
                    <span class="progress-value">{{ progressStats.percent }}%</span>
                </div>
                <div class="progress-bar-bg">
                    <div class="progress-bar-fill" :style="{ width: progressStats.percent + '%' }"></div>
                </div>
            </div>

            <div v-if="taskStore.loading" class="state-msg">
                <div class="ai-spinner">◌</div>
                <p style="margin-top: 8px">Đang tải...</p>
            </div>

            <div v-else-if="filteredTasks.length === 0" class="state-msg">
                <div class="empty-icon">✦</div>
                <p>Không có task nào.<br>Tạo task mới đi!</p>
            </div>

            <div v-else class="task-list">
                <div
                    v-for="task in filteredTasks"
                    :key="task.id"
                    :class="['task-card', { selected: selectedTask?.id === task.id }]"
                    @click="selectTask(task)"
                >
                    <div class="task-card-top">
                        <button
                            :class="['check-btn', { checked: task.status === 'done' }]"
                            @click.stop="handleComplete(task)"
                        >
                            <span v-if="task.status === 'done'">✓</span>
                        </button>
                        <span :class="['task-name', { done: task.status === 'done' }]">
                            {{ task.title }}
                        </span>
                    </div>
                    <div class="task-card-meta">
                        <span :class="['tag', task.priority]">{{ priorityLabel[task.priority] }}</span>
                        <span v-if="task.due_date" :class="['tag', 'due', { overdue: isOverdue(task) }]">
                            {{ formatDate(task.due_date) }}
                        </span>
                        <span v-if="task.AiAnalysis" class="tag ai">✨ AI</span>
                        <span v-if="task.Project" class="tag project"
                            :style="{ background: task.Project.color + '18', color: task.Project.color }">
                            <span class="tag-project-dot" :style="{ background: task.Project.color }"></span>
                            {{ task.Project.name }}
                        </span>
                    </div>
                </div>
            </div>
        </section>

        <!-- Detail panel -->
        <aside class="detail-panel" v-if="selectedTask">
            <!-- AI Analysis -->
            <div class="panel-block ai-block">
                <div class="panel-block-title ai-title">✨ AI Phân tích</div>

                <div v-if="!selectedTask.AiAnalysis" class="ai-waiting">
                    <div class="ai-spinner">◌</div>
                    <p>AI đang phân tích...</p>
                    <button class="btn-refresh" @click="refreshTask">Kiểm tra lại</button>
                </div>

                <div v-else>
                    <p class="ai-summary">{{ selectedTask.AiAnalysis.summary }}</p>

                    <div v-if="subtasks.length > 0" class="ai-steps">
                        <div class="ai-sub-title">Các bước thực hiện (Interactive Checklist)</div>
                        <div
                            v-for="(subtask, i) in subtasks"
                            :key="i"
                            class="ai-step-checklist"
                        >
                            <label class="checklist-item">
                                <input
                                    type="checkbox"
                                    v-model="subtask.done"
                                    @change="handleSubtaskChange(subtask)"
                                    class="subtask-checkbox"
                                />
                                <span class="step-num">{{ i + 1 }}</span>
                                <span :class="['subtask-text', { done: subtask.done }]">{{ subtask.text }}</span>
                            </label>
                        </div>
                    </div>

                    <div v-if="parseJson(selectedTask.AiAnalysis.risks_json).length" class="ai-risks">
                        <div class="ai-sub-title">⚠ Rủi ro</div>
                        <div
                            v-for="(risk, i) in parseJson(selectedTask.AiAnalysis.risks_json)"
                            :key="i"
                            class="risk-item"
                        >{{ risk }}</div>
                    </div>

                    <div v-if="selectedTask.AiAnalysis.tips" class="ai-tips">
                        <div class="ai-sub-title">💡 Lời khuyên</div>
                        <p>{{ selectedTask.AiAnalysis.tips }}</p>
                    </div>

                    <div v-if="parseJson(selectedTask.AiAnalysis.resources_json).length" class="ai-resources">
                        <div class="ai-sub-title">📚 Tài liệu & Link học tập tham khảo</div>
                        <div
                            v-for="(resource, i) in parseJson(selectedTask.AiAnalysis.resources_json)"
                            :key="i"
                            class="resource-item"
                        >
                            <a :href="resource.url" target="_blank" rel="noopener noreferrer" class="resource-link">
                                <span class="resource-icon">🔗</span>
                                <strong>{{ resource.title }}</strong>
                            </a>
                            <p class="resource-desc">{{ resource.description }}</p>
                        </div>
                    </div>

                    <div v-if="selectedTask.AiAnalysis.estimated_hours" class="ai-hours">
                        ⏱ Ước tính <strong>{{ selectedTask.AiAnalysis.estimated_hours }} giờ</strong>
                    </div>
                </div>
            </div>

            <!-- Pomodoro Timer Widget -->
            <div class="panel-block pomodoro-block">
                <div class="panel-block-title">⏱️ Tập trung Pomodoro</div>
                <div class="pomodoro-timer">
                    <div class="timer-display">{{ formatTimeLeft }}</div>
                    <div class="timer-mode">{{ timerMode === 'focus' ? '🎯 Tập trung' : '☕ Nghỉ ngơi' }}</div>
                    <div class="timer-progress-bg">
                        <div class="timer-progress-fill" :style="{ width: timerProgressPercent + '%' }"></div>
                    </div>
                    <div class="timer-controls">
                        <button class="btn-timer btn-timer-start" v-if="!timerRunning" @click="startTimer">▶ Bắt đầu</button>
                        <button class="btn-timer btn-timer-pause" v-else @click="pauseTimer">⏸ Tạm dừng</button>
                        <button class="btn-timer btn-timer-reset" @click="resetTimer">⏹ Đặt lại</button>
                        <button class="btn-timer btn-timer-skip" @click="skipTimer">⏭ Bỏ qua</button>
                    </div>
                    <div class="timer-stats" v-if="selectedTask.focus_duration > 0">
                        Tổng thời gian tập trung: <strong>{{ formatFocusDuration(selectedTask.focus_duration) }}</strong>
                    </div>
                </div>
            </div>

            <!-- Task info -->
            <div class="panel-block">
                <div class="panel-block-title">📌 Chi tiết</div>
                <div class="info-grid">
                    <span class="info-key">Trạng thái</span>
                    <select class="info-select" v-model="selectedTask.status" @change="handleStatusChange">
                        <option value="todo">Cần làm</option>
                        <option value="in_progress">Đang làm</option>
                        <option value="done">Hoàn thành</option>
                    </select>

                    <span class="info-key">Dự án</span>
                    <select class="info-select" v-model="selectedTask.project_id" @change="handleProjectChange">
                        <option :value="null">Không có</option>
                        <option v-for="proj in projectStore.projects" :key="proj.id" :value="proj.id">
                            {{ proj.name }}
                        </option>
                    </select>

                    <span class="info-key">Ưu tiên</span>
                    <select class="info-select" v-model="selectedTask.priority" @change="handlePriorityChange">
                        <option value="low">🟢 Thấp</option>
                        <option value="medium">🟡 Trung bình</option>
                        <option value="high">🟠 Cao</option>
                        <option value="urgent">🔴 Khẩn cấp</option>
                    </select>

                    <span class="info-key">Deadline</span>
                    <span :class="{ overdue: isOverdue(selectedTask) }">
                        {{ selectedTask.due_date ? formatDate(selectedTask.due_date) : '—' }}
                    </span>
                    <span class="info-key">Tạo lúc</span>
                    <span>{{ formatDate(selectedTask.created_at) }}</span>
                </div>
                <button class="btn-delete" @click="handleDelete(selectedTask)">🗑 Xóa task</button>
            </div>
        </aside>

        <!-- Empty detail -->
        <aside class="detail-panel detail-empty" v-else>
            <div class="empty-detail">
                <div class="empty-icon">✦</div>
                <p>Chọn một task để xem chi tiết và phân tích AI</p>
            </div>
        </aside>

        <!-- Modal tạo task -->
        <div v-if="showModal" class="overlay" @click.self="showModal = false">
            <div class="modal">
                <div class="modal-header">
                    <h2>Task mới</h2>
                    <button class="modal-close" @click="showModal = false">✕</button>
                </div>

                <div class="field">
                    <label>Tiêu đề *</label>
                    <input v-model="newTask.title" placeholder="Nhập tiêu đề công việc..." />
                </div>
                <div class="field">
                    <label>Mô tả</label>
                    <textarea v-model="newTask.description" placeholder="Mô tả chi tiết..."></textarea>
                </div>
                <div class="field">
                    <label>Dự án</label>
                    <select v-model="newTask.project_id">
                        <option :value="null">Không thuộc dự án nào</option>
                        <option v-for="proj in projectStore.projects" :key="proj.id" :value="proj.id">
                            {{ proj.name }}
                        </option>
                    </select>
                </div>
                <div class="field-row">
                    <div class="field">
                        <label>Độ ưu tiên</label>
                        <select v-model="newTask.priority">
                            <option value="low">🟢 Thấp</option>
                            <option value="medium">🟡 Trung bình</option>
                            <option value="high">🟠 Cao</option>
                            <option value="urgent">🔴 Khẩn cấp</option>
                        </select>
                    </div>
                    <div class="field">
                        <label>Deadline</label>
                        <input v-model="newTask.due_date" type="date" />
                    </div>
                </div>

                <p v-if="createError" class="form-error">{{ createError }}</p>

                <div class="modal-footer">
                    <button class="btn-cancel" @click="showModal = false">Hủy</button>
                    <button class="btn-submit" :disabled="creating" @click="handleCreate">
                        {{ creating ? 'Đang tạo...' : '✦ Tạo task' }}
                    </button>
                </div>
            </div>
        </div>

        <!-- Modal tạo project -->
        <div v-if="showProjectModal" class="overlay" @click.self="showProjectModal = false">
            <div class="modal project-modal">
                <div class="modal-header">
                    <h2>Dự án mới</h2>
                    <button class="modal-close" @click="showProjectModal = false">✕</button>
                </div>

                <div class="field">
                    <label>Tên dự án *</label>
                    <input v-model="newProject.name" placeholder="Nhập tên dự án..." />
                </div>

                <div class="field">
                    <label>Màu sắc</label>
                    <div class="color-picker-container">
                        <div class="preset-colors">
                            <button
                                v-for="color in presetColors"
                                :key="color"
                                type="button"
                                class="color-dot-btn"
                                :class="{ active: newProject.color === color }"
                                :style="{ background: color }"
                                @click="newProject.color = color"
                            ></button>
                        </div>
                        <div class="custom-color-picker">
                            <input type="color" v-model="newProject.color" class="color-picker-input" />
                            <span class="color-picker-label">Màu tùy chỉnh: {{ newProject.color }}</span>
                        </div>
                    </div>
                </div>

                <p v-if="projectError" class="form-error">{{ projectError }}</p>

                <div class="modal-footer">
                    <button class="btn-cancel" @click="showProjectModal = false">Hủy</button>
                    <button class="btn-submit" :disabled="creatingProject" @click="handleCreateProject">
                        {{ creatingProject ? 'Đang tạo...' : '✦ Tạo dự án' }}
                    </button>
                </div>
            </div>
        </div>

        <!-- Modal Báo cáo hiệu suất AI -->
        <div v-if="showAiReportModal" class="overlay" @click.self="showAiReportModal = false">
            <div class="modal report-modal">
                <div class="modal-header">
                    <h2>📊 Phân tích & Báo cáo Hiệu suất AI</h2>
                    <button class="modal-close" @click="showAiReportModal = false">✕</button>
                </div>

                <div v-if="loadingReport" class="modal-loading">
                    <div class="ai-spinner">◌</div>
                    <p>AI đang thu thập dữ liệu và lập báo cáo...</p>
                </div>

                <div v-else class="report-content">
                    <div class="report-summary-box">
                        <p>{{ aiReportData.summary }}</p>
                    </div>

                    <div class="report-section-title">💡 Điểm sáng năng suất (Insights)</div>
                    <div class="report-list">
                        <div v-for="(insight, i) in aiReportData.insights" :key="i" class="report-item-box insight-item">
                            <span class="report-bullet">✦</span>
                            <span>{{ insight }}</span>
                        </div>
                    </div>

                    <div class="report-section-title" style="margin-top: 20px">🚀 Khuyến nghị cải thiện</div>
                    <div class="report-list">
                        <div v-for="(rec, i) in aiReportData.recommendations" :key="i" class="report-item-box recommendation-item">
                            <span class="report-bullet">💡</span>
                            <span>{{ rec }}</span>
                        </div>
                    </div>
                </div>

                <div class="modal-footer">
                    <button class="btn-cancel" @click="showAiReportModal = false">Đóng</button>
                </div>
            </div>
        </div>

        <!-- Modal Tối ưu lịch trình AI -->
        <div v-if="showAiScheduleModal" class="overlay" @click.self="showAiScheduleModal = false">
            <div class="modal schedule-modal">
                <div class="modal-header">
                    <h2>📅 Lịch trình làm việc tối ưu hôm nay</h2>
                    <button class="modal-close" @click="showAiScheduleModal = false">✕</button>
                </div>

                <div v-if="loadingSchedule" class="modal-loading">
                    <div class="ai-spinner">◌</div>
                    <p>AI đang sắp xếp khung giờ làm việc lý tưởng cho bạn...</p>
                </div>

                <div v-else class="schedule-content">
                    <div class="schedule-explanation">
                        <p>{{ aiScheduleData.explanation }}</p>
                    </div>

                    <div v-if="aiScheduleData.schedule && aiScheduleData.schedule.length > 0" class="timeline">
                        <div v-for="(slot, i) in aiScheduleData.schedule" :key="i" class="timeline-slot">
                            <div class="slot-time">{{ slot.time }}</div>
                            <div class="slot-body">
                                <div class="slot-title">{{ slot.task_title }}</div>
                                <div class="slot-reason">{{ slot.reason }}</div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="modal-footer">
                    <button class="btn-cancel" @click="showAiScheduleModal = false">Đóng</button>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth.store';
import { useTaskStore } from '../stores/task.store';
import { taskAPI } from '../api/index';
import { useProjectStore } from '../stores/project.store';

const router        = useRouter();
const authStore     = useAuthStore();
const taskStore     = useTaskStore();
const projectStore  = useProjectStore();

const showModal    = ref(false);
const creating     = ref(false);
const createError  = ref('');
const activeFilter = ref('all');
const selectedTask = ref(null);

const newTask = ref({ title: '', description: '', priority: 'medium', due_date: '', project_id: null });

const priorityLabel = {
    low: 'Thấp', medium: 'Trung bình', high: 'Cao', urgent: 'Khẩn cấp',
};


// Reactive Subtasks State
const subtasks = ref([]);

const getSubtasks = (aiAnalysis) => {
    if (!aiAnalysis) return [];
    if (aiAnalysis.subtasks_json) {
        const list = parseJson(aiAnalysis.subtasks_json);
        if (list && list.length > 0) return list;
    }
    if (aiAnalysis.steps_json) {
        const steps = parseJson(aiAnalysis.steps_json);
        if (steps && steps.length > 0) {
            return steps.map(step => ({ text: step, done: false }));
        }
    }
    return [];
};

watch(() => selectedTask.value, (newTask) => {
    if (newTask && newTask.AiAnalysis) {
        subtasks.value = getSubtasks(newTask.AiAnalysis);
    } else {
        subtasks.value = [];
    }
}, { immediate: true });

const saveSubtasks = async () => {
    if (!selectedTask.value || !selectedTask.value.AiAnalysis) return;
    selectedTask.value.AiAnalysis.subtasks_json = JSON.stringify(subtasks.value);
    await taskAPI.updateAiAnalysis(selectedTask.value.id, { subtasks_json: subtasks.value });
};

const handleSubtaskChange = async (subtask) => {
    if (subtask.done) {
        playSuccessSound();
    } else {
        playClickSound();
    }
    await saveSubtasks();
};

// Trạng thái dự án và bộ lọc
const activeProject = ref(null);
const showProjectModal = ref(false);
const creatingProject = ref(false);
const projectError = ref('');
const newProject = ref({ name: '', color: '#534AB7' });
const presetColors = ['#534AB7', '#A89CFF', '#22C48A', '#FF8A8A', '#FFB800', '#FF5B5B', '#00C2FF', '#D84AFF'];

// Báo cáo năng suất AI & Lập lịch trình
const showAiReportModal = ref(false);
const loadingReport = ref(false);
const aiReportData = ref({ summary: '', insights: [], recommendations: [] });

const showAiScheduleModal = ref(false);
const loadingSchedule = ref(false);
const aiScheduleData = ref({ explanation: '', schedule: [] });

// Pomodoro Timer States
const timerRunning = ref(false);
const timerMode = ref('focus'); // 'focus' | 'break'
const timeLeft = ref(25 * 60);
let timerInterval = null;

const maxTime = computed(() => timerMode.value === 'focus' ? 25 * 60 : 5 * 60);
const timerProgressPercent = computed(() => ((maxTime.value - timeLeft.value) / maxTime.value) * 100);

const formatTimeLeft = computed(() => {
    const m = Math.floor(timeLeft.value / 60);
    const s = timeLeft.value % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
});

const formatFocusDuration = (sec) => {
    if (!sec) return '0 phút';
    const m = Math.floor(sec / 60);
    if (m < 60) return `${m} phút`;
    const h = Math.floor(m / 60);
    const rm = m % 60;
    return rm > 0 ? `${h} giờ ${rm} phút` : `${h} giờ`;
};

const playSuccessSound = () => {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const playNote = (freq, startTime, duration) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle'; // Soft, warm premium tone
            osc.frequency.setValueAtTime(freq, startTime);
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(0.15, startTime + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(startTime);
            osc.stop(startTime + duration);
        };
        const now = ctx.currentTime;
        playNote(659.25, now, 0.15);      // E5
        playNote(880.00, now + 0.08, 0.15); // A5
        playNote(1109.73, now + 0.16, 0.4); // C#6
    } catch (e) {
        console.error(e);
    }
};

const playClickSound = () => {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1000, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(500, ctx.currentTime + 0.04);
        gain.gain.setValueAtTime(0.04, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.04);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.05);
    } catch (e) {
        console.error(e);
    }
};

const playDeleteSound = () => {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(250, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(70, ctx.currentTime + 0.25);
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
    } catch (e) {
        console.error(e);
    }
};

const playMagicSound = () => {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const playNote = (freq, startTime, duration) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, startTime);
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(0.08, startTime + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(startTime);
            osc.stop(startTime + duration);
        };
        const now = ctx.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98]; // C5, E5, G5, C6, E6, G6
        notes.forEach((freq, idx) => {
            playNote(freq, now + idx * 0.04, 0.2);
        });
    } catch (e) {
        console.error(e);
    }
};

const playTimerBeep = () => {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const playNote = (freq, startTime, duration) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, startTime);
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(0.2, startTime + 0.04);
            gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(startTime);
            osc.stop(startTime + duration);
        };
        const now = ctx.currentTime;
        // Ascending triplet played twice for alarm notification
        playNote(523.25, now, 0.3);       // C5
        playNote(659.25, now + 0.15, 0.3); // E5
        playNote(783.99, now + 0.3, 0.5);  // G5
        
        playNote(523.25, now + 0.6, 0.3);  // C5
        playNote(659.25, now + 0.75, 0.3); // E5
        playNote(783.99, now + 0.9, 0.6);  // G5
    } catch (e) {
        console.error(e);
    }
};

const startTimer = () => {
    if (timerRunning.value) return;
    timerRunning.value = true;
    timerInterval = setInterval(async () => {
        if (timeLeft.value > 0) {
            timeLeft.value--;
        } else {
            clearInterval(timerInterval);
            timerRunning.value = false;
            playTimerBeep();
            
            if (timerMode.value === 'focus') {
                if (selectedTask.value) {
                    selectedTask.value.focus_duration = (selectedTask.value.focus_duration || 0) + 25 * 60;
                    await taskAPI.update(selectedTask.value.id, { focus_duration: selectedTask.value.focus_duration });
                }
                alert('Tuyệt vời! Bạn đã hoàn thành 25 phút tập trung. Hãy nghỉ ngơi một chút nhé!');
                timerMode.value = 'break';
                timeLeft.value = 5 * 60;
            } else {
                alert('Thời gian nghỉ đã hết. Sẵn sàng tiếp tục tập trung chưa?');
                timerMode.value = 'focus';
                timeLeft.value = 25 * 60;
            }
        }
    }, 1000);
};

const pauseTimer = () => {
    timerRunning.value = false;
    clearInterval(timerInterval);
};

const resetTimer = () => {
    pauseTimer();
    timerMode.value = 'focus';
    timeLeft.value = 25 * 60;
};

const skipTimer = () => {
    pauseTimer();
    if (timerMode.value === 'focus') {
        timerMode.value = 'break';
        timeLeft.value = 5 * 60;
    } else {
        timerMode.value = 'focus';
        timeLeft.value = 25 * 60;
    }
};



// AI Performance Report Logic
const openAiReport = async () => {
    showAiReportModal.value = true;
    loadingReport.value = true;
    playMagicSound();
    try {
        const res = await taskAPI.getAiReport();
        aiReportData.value = res.data;
        playMagicSound();
    } catch (e) {
        aiReportData.value = {
            summary: 'Lỗi tải báo cáo hiệu suất cá nhân từ AI.',
            insights: ['Không thể lấy dữ liệu phân tích công việc lúc này.'],
            recommendations: ['Vui lòng kiểm tra lại sau ít phút.']
        };
    } finally {
        loadingReport.value = false;
    }
};

// AI Daily Scheduler Logic
const openAiSchedule = async () => {
    showAiScheduleModal.value = true;
    loadingSchedule.value = true;
    playMagicSound();
    try {
        const res = await taskAPI.getAiSchedule();
        aiScheduleData.value = res.data;
        playMagicSound();
    } catch (e) {
        aiScheduleData.value = {
            explanation: 'Không thể tải lịch trình phân bổ hôm nay từ AI.',
            schedule: []
        };
    } finally {
        loadingSchedule.value = false;
    }
};

onMounted(() => {
    taskStore.fetchAll();
    projectStore.fetchAll();
});

const initials = computed(() => {
    const name = authStore.user?.username || '';
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
});

// Bộ lọc nâng cao: Kết hợp lọc theo trạng thái và lọc theo dự án
const filteredTasks = computed(() => {
    let list = taskStore.tasks;
    if (activeProject.value) {
        list = list.filter(t => t.project_id === activeProject.value);
    }
    if (activeFilter.value && activeFilter.value !== 'all') {
        list = list.filter(t => t.status === activeFilter.value);
    }
    return list;
});

// Thống kê tiến độ hoàn thành cho công việc đang được hiển thị
const progressStats = computed(() => {
    const list = filteredTasks.value;
    const total = list.length;
    const completed = list.filter(t => t.status === 'done').length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, percent };
});

const filterTitle = computed(() => {
    if (activeProject.value) {
        const proj = projectStore.projects.find(p => p.id === activeProject.value);
        const name = proj ? proj.name : 'Dự án';
        const statusText = {
            all: 'Tất cả task',
            todo: 'Cần làm',
            in_progress: 'Đang làm',
            done: 'Hoàn thành'
        }[activeFilter.value];
        return `${statusText} - ${name}`;
    }
    return {
        all: 'Tất cả task', todo: 'Cần làm',
        in_progress: 'Đang làm', done: 'Hoàn thành',
    }[activeFilter.value];
});

const selectFilter = (filter) => {
    playClickSound();
    activeFilter.value = filter;
    activeProject.value = null;
};

const filterByProject = (projectId) => {
    playClickSound();
    activeProject.value = projectId;
    activeFilter.value = 'all';
};

const isOverdue = (task) => {
    if (!task.due_date || task.status === 'done') return false;
    return new Date() > new Date(task.due_date);
};

const formatDate = (d) => new Date(d).toLocaleDateString('vi-VN');

const parseJson = (str) => {
    try {
        const res = JSON.parse(str);
        return Array.isArray(res) ? res : [];
    } catch {
        return [];
    }
};

const selectTask = (task) => { 
    playClickSound();
    selectedTask.value = task;
    resetTimer(); // Reset pomodoro timer on task selection
};

const refreshTask = async () => {
    const res = await taskAPI.getOne(selectedTask.value.id);
    selectedTask.value = res.data;
    const idx = taskStore.tasks.findIndex(t => t.id === res.data.id);
    if (idx !== -1) taskStore.tasks[idx] = res.data;
};

const handleComplete = async (task) => {
    if (task.status === 'done') return;
    playSuccessSound();
    await taskStore.complete(task.id);
    if (selectedTask.value?.id === task.id) selectedTask.value.status = 'done';
};

const handleStatusChange = async () => {
    await taskAPI.update(selectedTask.value.id, { status: selectedTask.value.status });
};

const handleProjectChange = async () => {
    if (!selectedTask.value) return;
    await taskAPI.update(selectedTask.value.id, { project_id: selectedTask.value.project_id });
    await refreshTask();
};

const handlePriorityChange = async () => {
    if (!selectedTask.value) return;
    await taskAPI.update(selectedTask.value.id, { priority: selectedTask.value.priority });
};

const handleDelete = async (task) => {
    if (!confirm('Xóa task này?')) return;
    playDeleteSound();
    await taskStore.delete(task.id);
    selectedTask.value = null;
};

const handleCreate = async () => {
    if (!newTask.value.title) { createError.value = 'Vui lòng nhập tiêu đề'; return; }
    try {
        creating.value = true;
        createError.value = '';
        const task = await taskStore.create({ 
            ...newTask.value, 
            due_date: newTask.value.due_date || null,
            project_id: newTask.value.project_id || null
        });
        playSuccessSound();
        showModal.value = false;
        newTask.value = { title: '', description: '', priority: 'medium', due_date: '', project_id: null };
        selectedTask.value = task;
        if (!task.AiAnalysis) setTimeout(refreshTask, 5000);
    } catch (err) {
        createError.value = err.response?.data?.message || 'Tạo thất bại';
    } finally {
        creating.value = false;
    }
};

const handleCreateProject = async () => {
    if (!newProject.value.name.trim()) {
        projectError.value = 'Vui lòng nhập tên dự án';
        return;
    }
    try {
        creatingProject.value = true;
        projectError.value = '';
        const proj = await projectStore.create({
            name: newProject.value.name.trim(),
            color: newProject.value.color
        });
        playSuccessSound();
        showProjectModal.value = false;
        newProject.value = { name: '', color: '#534AB7' };
        filterByProject(proj.id);
    } catch (err) {
        projectError.value = err.response?.data?.message || 'Tạo dự án thất bại';
    } finally {
        creatingProject.value = false;
    }
};

const handleDeleteProject = async (projectId) => {
    if (!confirm('Xóa dự án này? Các task thuộc dự án sẽ không còn thuộc dự án nào.')) return;
    try {
        playDeleteSound();
        await projectStore.delete(projectId);
        if (activeProject.value === projectId) {
            selectFilter('all');
        }
        taskStore.tasks.forEach(t => {
            if (t.project_id === projectId) {
                t.project_id = null;
                t.Project = null;
            }
        });
        if (selectedTask.value && selectedTask.value.project_id === projectId) {
            selectedTask.value.project_id = null;
            selectedTask.value.Project = null;
        }
    } catch (err) {
        alert('Xóa dự án thất bại');
    }
};

const handleLogout = () => { authStore.logout(); router.push('/login'); };
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap');

* { box-sizing: border-box; margin: 0; padding: 0; }

.app {
    display: grid;
    grid-template-columns: 260px 1fr 360px;
    min-height: 100vh;
    background: #F4F2EE;
    font-family: 'Outfit', sans-serif;
    color: #1a1a1a;
}

/* ── Sidebar ── */
.sidebar {
    background: #1C1A2E;
    padding: 28px 20px;
    display: flex;
    flex-direction: column;
    gap: 36px;
    color: #fff;
    border-right: 1px solid rgba(255, 255, 255, 0.05);
}

.brand {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 0 4px;
}
.brand-icon {
    font-size: 26px;
    color: #A89CFF;
    filter: drop-shadow(0 0 6px rgba(168, 156, 255, 0.4));
}
.brand-name {
    font-size: 15px;
    font-weight: 700;
    line-height: 1.25;
    color: #E8E6FF;
    letter-spacing: .5px;
}

.nav-section { display: flex; flex-direction: column; gap: 4px; }
.nav-label {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    color: #6B6882;
    padding: 0 12px;
    margin-bottom: 6px;
}
.nav-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 10px;
    border: none;
    background: transparent;
    color: #9B98B4;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    text-align: left;
    font-family: 'Outfit', sans-serif;
    transition: all .2s cubic-bezier(0.4, 0, 0.2, 1);
    position: relative;
}
.nav-item:hover {
    background: rgba(42, 40, 64, 0.6);
    color: #E8E6FF;
}
.nav-item.active {
    background: #2A2840;
    color: #A89CFF;
    font-weight: 600;
}
.nav-icon { font-size: 15px; }
.nav-count {
    margin-left: auto;
    background: #3D3A5C;
    color: #A89CFF;
    font-size: 11px;
    padding: 2px 8px;
    border-radius: 20px;
    font-family: 'JetBrains Mono', monospace;
    font-weight: 500;
}
.nav-count.red { background: #4A2030; color: #FF8A8A; }

/* ── Project List Sidebar ── */
.project-list-nav {
    display: flex;
    flex-direction: column;
    gap: 4px;
}
.project-item {
    padding-right: 8px;
}
.project-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
}
.project-name-text {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 140px;
}
.btn-delete-project {
    opacity: 0;
    pointer-events: none;
    background: transparent;
    border: none;
    color: #FF8A8A;
    font-size: 11px;
    cursor: pointer;
    margin-left: auto;
    padding: 4px;
    line-height: 1;
    border-radius: 4px;
    transition: all .15s ease;
}
.project-item:hover .btn-delete-project {
    opacity: 1;
    pointer-events: auto;
}
.btn-delete-project:hover {
    background: rgba(255, 138, 138, 0.15);
    color: #FF5B5B;
}

.add-project {
    color: #A89CFF;
    border: 1px dashed rgba(168, 156, 255, 0.25);
    background: transparent;
    justify-content: center;
    margin-top: 6px;
    font-size: 13px;
    font-weight: 500;
}
.add-project:hover {
    background: rgba(168, 156, 255, 0.08);
    border-color: #A89CFF;
}
.add-icon { font-size: 14px; font-weight: bold; }

.sidebar-footer { margin-top: auto; display: flex; flex-direction: column; gap: 12px; }
.user-chip {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px;
    background: rgba(42, 40, 64, 0.5);
    border-radius: 12px;
    border: 1px solid rgba(255, 255, 255, 0.03);
}
.avatar {
    width: 36px; height: 36px;
    background: #A89CFF;
    color: #1C1A2E;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    font-weight: 700;
    flex-shrink: 0;
    box-shadow: 0 4px 12px rgba(168, 156, 255, 0.2);
}
.user-details {
    display: flex;
    flex-direction: column;
    gap: 2px;
    overflow: hidden;
}
.user-name { font-size: 13px; font-weight: 600; color: #E8E6FF; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.user-email { font-size: 11px; color: #6B6882; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.logout-btn {
    padding: 10px;
    background: transparent;
    border: 1px solid #2A2840;
    color: #6B6882;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    font-family: 'Outfit', sans-serif;
    transition: all .2s;
    text-align: center;
}
.logout-btn:hover { border-color: #FF8A8A; color: #FF8A8A; background: rgba(255, 138, 138, 0.05); }

/* ── Task section ── */
.task-section {
    padding: 32px 28px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    overflow-y: auto;
}
.section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
}
.section-title { font-size: 26px; font-weight: 700; letter-spacing: -0.5px; }
.section-sub { font-size: 14px; color: #888; margin-top: 4px; }

.btn-create {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 20px;
    background: #1C1A2E;
    color: #A89CFF;
    border: none;
    border-radius: 12px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    font-family: 'Outfit', sans-serif;
    box-shadow: 0 4px 12px rgba(28, 26, 46, 0.15);
    transition: all .2s cubic-bezier(0.4, 0, 0.2, 1);
}
.btn-create:hover {
    background: #2A2840;
    transform: translateY(-1px);
    box-shadow: 0 6px 16px rgba(28, 26, 46, 0.25);
}

/* ── Progress Bar ── */
.progress-container {
    background: white;
    border: 1.5px solid #ECEAE4;
    border-radius: 14px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.01);
}
.progress-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
}
.progress-title {
    font-size: 13px;
    font-weight: 600;
    color: #666;
}
.progress-value {
    font-size: 14px;
    font-weight: 700;
    color: #534AB7;
    font-family: 'JetBrains Mono', monospace;
}
.progress-bar-bg {
    height: 8px;
    background: #F4F2EE;
    border-radius: 4px;
    overflow: hidden;
}
.progress-bar-fill {
    height: 100%;
    background: linear-gradient(90deg, #534AB7, #A89CFF);
    border-radius: 4px;
    transition: width 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.state-msg {
    text-align: center;
    color: #999;
    padding: 80px 0;
    font-size: 15px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
}
.empty-icon { font-size: 38px; color: #ccc; }

.task-list { display: flex; flex-direction: column; gap: 10px; }

.task-card {
    background: white;
    border: 1.5px solid #ECEAE4;
    border-radius: 16px;
    padding: 16px 18px;
    cursor: pointer;
    transition: all .2s cubic-bezier(0.4, 0, 0.2, 1);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.015);
}
.task-card:hover {
    border-color: #A89CFF;
    transform: translateY(-2px);
    box-shadow: 0 8px 24px rgba(168, 156, 255, 0.08);
}
.task-card.selected {
    border-color: #A89CFF;
    border-width: 2.5px;
    background: #FDFCFF;
    box-shadow: 0 8px 24px rgba(168, 156, 255, 0.15);
}

.task-card-top {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 10px;
}
.check-btn {
    width: 20px; height: 20px;
    border: 2px solid #D0CEEA;
    border-radius: 6px;
    background: white;
    cursor: pointer;
    flex-shrink: 0;
    margin-top: 1px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    color: white;
    transition: all .2s;
}
.check-btn:hover {
    border-color: #22C48A;
    background: rgba(34, 196, 138, 0.08);
}
.check-btn.checked { background: #22C48A; border-color: #22C48A; }
.task-name { font-size: 14px; font-weight: 600; line-height: 1.4; color: #222; }
.task-name.done { text-decoration: line-through; color: #bbb; }

.task-card-meta { display: flex; gap: 8px; flex-wrap: wrap; margin-left: 32px; }
.tag {
    font-size: 11px;
    padding: 3px 10px;
    border-radius: 20px;
    font-weight: 600;
    background: #F0EEF8;
    color: #7A6EAA;
    display: flex;
    align-items: center;
    gap: 6px;
}
.tag.low     { background: #EAFAF2; color: #1A7A4A; }
.tag.medium  { background: #EEF0FF; color: #4A4AB0; }
.tag.high    { background: #FFF4E5; color: #B06010; }
.tag.urgent  { background: #FFF0F0; color: #C03030; }
.tag.due     { background: #F5F5F5; color: #777; }
.tag.due.overdue { background: #FFF0F0; color: #C03030; }
.tag.ai      { background: #EEF0FF; color: #534AB7; font-weight: bold; border: 1px solid rgba(83, 74, 183, 0.15); }
.tag.project { font-weight: 600; }
.tag-project-dot { width: 6px; height: 6px; border-radius: 50%; }

/* ── Detail panel ── */
.detail-panel {
    background: white;
    border-left: 1px solid #ECEAE4;
    padding: 28px 24px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 20px;
}
.detail-empty {
    align-items: center;
    justify-content: center;
}
.empty-detail {
    text-align: center;
    color: #bbb;
    font-size: 14px;
    line-height: 1.6;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
}

.panel-block {
    border: 1.5px solid #ECEAE4;
    border-radius: 16px;
    padding: 18px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.005);
}
.panel-block-title {
    font-size: 13px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: #888;
    margin-bottom: 16px;
}

/* AI Block */
.ai-block {
    border-color: rgba(168, 156, 255, 0.3);
    background: linear-gradient(180deg, rgba(253, 252, 255, 1) 0%, rgba(248, 247, 255, 0.6) 100%);
    position: relative;
    overflow: hidden;
}
.ai-block::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 4px;
    background: linear-gradient(90deg, #A89CFF, #534AB7);
}
.ai-title {
    color: #534AB7;
}

.ai-waiting { text-align: center; color: #888; font-size: 14px; padding: 20px 0; }
.ai-spinner { font-size: 28px; color: #A89CFF; animation: spin 2s linear infinite; display: inline-block; margin-bottom: 12px; }
@keyframes spin { to { transform: rotate(360deg); } }
.btn-refresh {
    margin-top: 14px;
    padding: 8px 18px;
    background: #EEF0FF;
    color: #534AB7;
    border: none;
    border-radius: 10px;
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
    font-family: 'Outfit', sans-serif;
    transition: all .2s;
}
.btn-refresh:hover {
    background: #e1e4ff;
    transform: translateY(-1px);
}

.ai-summary {
    font-size: 14px;
    color: #333;
    line-height: 1.6;
    background: rgba(255, 255, 255, 0.8);
    border: 1px solid rgba(168, 156, 255, 0.15);
    border-radius: 12px;
    padding: 12px 14px;
    margin-bottom: 16px;
    font-weight: 500;
}
.ai-sub-title {
    font-size: 12px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: .5px;
    color: #888;
    margin-bottom: 10px;
}
.ai-steps { margin-bottom: 16px; }
.ai-step {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    margin-bottom: 8px;
    font-size: 13px;
    color: #444;
    line-height: 1.5;
}
.step-num {
    width: 22px; height: 22px;
    background: #1C1A2E;
    color: #A89CFF;
    border-radius: 8px;
    font-size: 11px;
    font-family: 'JetBrains Mono', monospace;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    font-weight: 600;
}
.ai-risks { margin-bottom: 16px; }
.risk-item {
    font-size: 13px;
    color: #B06010;
    background: #FFF4E5;
    border-radius: 8px;
    padding: 8px 12px;
    margin-bottom: 6px;
    line-height: 1.4;
    font-weight: 500;
}
.ai-tips { margin-bottom: 16px; font-size: 13px; color: #555; line-height: 1.6; }
.ai-hours {
    font-size: 13px;
    color: #534AB7;
    background: #EEF0FF;
    border-radius: 10px;
    padding: 10px 14px;
    text-align: center;
    font-weight: 600;
}

.info-grid {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 12px 20px;
    align-items: center;
    font-size: 13px;
    margin-bottom: 20px;
}
.info-key { color: #888; font-weight: 500; }
.info-select {
    padding: 6px 10px;
    border: 1.5px solid #ECEAE4;
    border-radius: 8px;
    font-size: 13px;
    font-family: 'Outfit', sans-serif;
    outline: none;
    background: white;
    width: 100%;
    cursor: pointer;
    transition: all .15s;
}
.info-select:focus {
    border-color: #A89CFF;
}
.overdue { color: #C03030; font-weight: 600; }

.btn-delete {
    width: 100%;
    padding: 11px;
    background: #FFF5F5;
    color: #C03030;
    border: 1.5px solid #FFD5D5;
    border-radius: 10px;
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
    font-family: 'Outfit', sans-serif;
    transition: all .2s;
}
.btn-delete:hover { background: #FFE5E5; border-color: #FF8A8A; }

/* ── Modal & Overlays ── */
.overlay {
    position: fixed; inset: 0;
    background: rgba(28,26,46,.45);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 200;
    backdrop-filter: blur(12px);
}
.modal {
    background: white;
    border-radius: 20px;
    padding: 32px;
    width: 100%;
    max-width: 500px;
    box-shadow: 0 24px 64px rgba(28, 26, 46, 0.2);
    border: 1px solid rgba(168, 156, 255, 0.1);
}
.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24px;
}
.modal-header h2 { font-size: 20px; font-weight: 700; letter-spacing: -0.5px; }
.modal-close {
    background: #F4F2EE;
    border: none;
    width: 32px; height: 32px;
    border-radius: 50%;
    cursor: pointer;
    font-size: 12px;
    color: #777;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all .15s;
}
.modal-close:hover {
    background: #ECEAE4;
    color: #222;
}

.field { margin-bottom: 18px; }
.field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
label { display: block; font-size: 13px; color: #555; margin-bottom: 6px; font-weight: 600; }
input, select, textarea {
    width: 100%;
    padding: 11px 14px;
    border: 1.5px solid #ECEAE4;
    border-radius: 10px;
    font-size: 14px;
    outline: none;
    font-family: 'Outfit', sans-serif;
    transition: all .2s;
    background: #fff;
}
textarea { height: 90px; resize: vertical; }
input:focus, select:focus, textarea:focus {
    border-color: #A89CFF;
    box-shadow: 0 0 0 3px rgba(168, 156, 255, 0.15);
}
.form-error { color: #C03030; font-size: 13px; margin-bottom: 12px; font-weight: 500; }
.modal-footer { display: flex; gap: 12px; justify-content: flex-end; margin-top: 24px; }

.btn-cancel {
    padding: 11px 22px;
    background: #F4F2EE;
    border: none;
    border-radius: 10px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 600;
    font-family: 'Outfit', sans-serif;
    color: #555;
    transition: all .15s;
}
.btn-cancel:hover { background: #ECEAE4; color: #222; }

.btn-submit {
    padding: 11px 24px;
    background: #1C1A2E;
    color: #A89CFF;
    border: none;
    border-radius: 10px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 600;
    font-family: 'Outfit', sans-serif;
    box-shadow: 0 4px 12px rgba(28, 26, 46, 0.15);
    transition: all .2s;
}
.btn-submit:hover {
    background: #2A2840;
    transform: translateY(-1px);
    box-shadow: 0 6px 16px rgba(28, 26, 46, 0.25);
}
.btn-submit:disabled { opacity: 0.6; cursor: not-allowed; transform: none; box-shadow: none; }

/* ── Custom Project Color Picker ── */
.color-picker-container {
    display: flex;
    flex-direction: column;
    gap: 12px;
    background: #F8F7FF;
    padding: 16px;
    border-radius: 12px;
    border: 1px solid rgba(168, 156, 255, 0.15);
}
.preset-colors {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
}
.color-dot-btn {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 2px solid white;
    cursor: pointer;
    box-shadow: 0 2px 6px rgba(0,0,0,0.15);
    transition: all .15s ease;
}
.color-dot-btn:hover {
    transform: scale(1.15);
}
.color-dot-btn.active {
    transform: scale(1.2);
    box-shadow: 0 0 0 2.5px #1C1A2E, 0 2px 6px rgba(0,0,0,0.15);
}
.custom-color-picker {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 4px;
    border-top: 1px solid rgba(0,0,0,0.06);
    padding-top: 12px;
}
.color-picker-input {
    width: 32px;
    height: 32px;
    padding: 0;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    background: transparent;
}
.color-picker-label {
    font-size: 13px;
    font-weight: 500;
    color: #666;
}

/* ── AI Learning Resources ── */
.ai-resources {
    margin-bottom: 16px;
}
.resource-item {
    background: rgba(255, 255, 255, 0.85);
    border: 1px solid rgba(168, 156, 255, 0.2);
    border-radius: 10px;
    padding: 10px 12px;
    margin-bottom: 8px;
    transition: all 0.2s ease;
}
.resource-item:hover {
    border-color: #534AB7;
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(83, 74, 183, 0.05);
}
.resource-link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: #534AB7;
    text-decoration: none;
    font-size: 13px;
    margin-bottom: 4px;
    transition: color 0.15s;
}
.resource-link:hover {
    color: #A89CFF;
}
.resource-icon {
    font-size: 11px;
}
.resource-desc {
    font-size: 12px;
    color: #666;
    line-height: 1.4;
}

/* ── Interactive Checklist ── */
.ai-step-checklist {
    margin-bottom: 10px;
}
.checklist-item {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    cursor: pointer;
    user-select: none;
}
.subtask-checkbox {
    width: 18px;
    height: 18px;
    border-radius: 4px;
    border: 2px solid #D0CEEA;
    margin-top: 2px;
    cursor: pointer;
    flex-shrink: 0;
}
.subtask-checkbox:checked {
    accent-color: #22C48A;
}
.subtask-text {
    font-size: 13px;
    color: #444;
    line-height: 1.5;
    transition: all 0.15s;
}
.subtask-text.done {
    text-decoration: line-through;
    color: #aaa;
}

/* ── Pomodoro Timer Widget ── */
.pomodoro-block {
    background: #FFFDFC;
    border-color: rgba(255, 138, 138, 0.2);
}
.pomodoro-timer {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 8px 0;
}
.timer-display {
    font-size: 42px;
    font-weight: 700;
    font-family: 'JetBrains Mono', monospace;
    color: #1C1A2E;
    letter-spacing: -1px;
    line-height: 1.1;
}
.timer-mode {
    font-size: 12px;
    font-weight: 600;
    color: #666;
    margin-bottom: 12px;
}
.timer-progress-bg {
    width: 100%;
    height: 6px;
    background: #F4F2EE;
    border-radius: 3px;
    overflow: hidden;
    margin-bottom: 16px;
}
.timer-progress-fill {
    height: 100%;
    background: linear-gradient(90deg, #FF8A8A, #FF5B5B);
    border-radius: 3px;
    transition: width 0.2s linear;
}
.timer-controls {
    display: flex;
    gap: 8px;
    margin-bottom: 14px;
    width: 100%;
}
.btn-timer {
    flex: 1;
    padding: 8px;
    border: none;
    border-radius: 8px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    font-family: 'Outfit', sans-serif;
    transition: all 0.15s;
    text-align: center;
}
.btn-timer-start {
    background: #1C1A2E;
    color: #A89CFF;
}
.btn-timer-start:hover {
    background: #2A2840;
}
.btn-timer-pause {
    background: #FFF0F0;
    color: #C03030;
    border: 1px solid #FFD5D5;
}
.btn-timer-pause:hover {
    background: #FFE5E5;
}
.btn-timer-reset {
    background: #F4F2EE;
    color: #666;
}
.btn-timer-reset:hover {
    background: #ECEAE4;
}
.btn-timer-skip {
    background: #F8F7FF;
    color: #534AB7;
    border: 1px solid rgba(83, 74, 183, 0.1);
}
.btn-timer-skip:hover {
    background: #EEF0FF;
}
.timer-stats {
    font-size: 11px;
    color: #888;
    margin-top: 4px;
}

/* ── Modals / Performance Report & Scheduler ── */
.btn-ai-report {
    color: #A89CFF;
    margin-top: 12px;
    background: rgba(168, 156, 255, 0.05);
    border: 1px solid rgba(168, 156, 255, 0.1);
}
.btn-ai-report:hover {
    background: rgba(168, 156, 255, 0.15);
}
.btn-schedule {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 10px 18px;
    background: #FFF8F0;
    color: #B06010;
    border: 1px solid #FFF0D0;
    border-radius: 12px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    font-family: 'Outfit', sans-serif;
    transition: all .2s;
    box-shadow: 0 4px 12px rgba(176, 96, 16, 0.05);
}
.btn-schedule:hover {
    background: #FFF0E0;
    border-color: #B06010;
    transform: translateY(-1px);
}

.report-modal, .schedule-modal {
    max-width: 600px;
}
.modal-loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 60px 0;
    color: #666;
    gap: 12px;
}
.report-summary-box {
    background: #F8F7FF;
    border-left: 4px solid #534AB7;
    padding: 14px 16px;
    border-radius: 0 12px 12px 0;
    margin-bottom: 20px;
    font-size: 14px;
    line-height: 1.6;
    color: #333;
}
.report-section-title {
    font-size: 13px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: #666;
    margin-bottom: 10px;
}
.report-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
}
.report-item-box {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    padding: 10px 14px;
    border-radius: 10px;
    font-size: 13px;
    line-height: 1.5;
}
.insight-item {
    background: #EEF0FF;
    color: #4A4AB0;
    border: 1px solid rgba(74, 74, 176, 0.1);
}
.recommendation-item {
    background: #FFFDF0;
    color: #A07000;
    border: 1px solid rgba(160, 112, 0, 0.1);
}
.report-bullet {
    font-weight: bold;
}

.schedule-explanation {
    background: #FFF8F0;
    border-left: 4px solid #B06010;
    padding: 12px 16px;
    border-radius: 0 12px 12px 0;
    margin-bottom: 20px;
    font-size: 14px;
    color: #555;
    line-height: 1.5;
}
.timeline {
    display: flex;
    flex-direction: column;
    gap: 12px;
}
.timeline-slot {
    display: flex;
    gap: 16px;
}
.slot-time {
    width: 100px;
    font-family: 'JetBrains Mono', monospace;
    font-weight: 600;
    color: #534AB7;
    font-size: 13px;
    text-align: right;
    padding-top: 8px;
    flex-shrink: 0;
}
.slot-body {
    background: white;
    border: 1.5px solid #ECEAE4;
    border-radius: 12px;
    padding: 12px 16px;
    flex-grow: 1;
    box-shadow: 0 2px 8px rgba(0,0,0,0.01);
}
.slot-title {
    font-weight: 600;
    font-size: 14px;
    color: #222;
    margin-bottom: 4px;
}
.slot-reason {
    font-size: 12px;
    color: #666;
    line-height: 1.4;
}
</style>