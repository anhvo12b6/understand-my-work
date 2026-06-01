import { defineStore } from 'pinia';
import { taskAPI } from '../api/index';

export const useTaskStore = defineStore('task', {
    state: () => ({
        tasks:       [],
        currentTask: null,
        loading:     false,
    }),

    getters: {
        todoTasks:     (state) => state.tasks.filter(t => t.status === 'todo'),
        inProgressTasks: (state) => state.tasks.filter(t => t.status === 'in_progress'),
        doneTasks:     (state) => state.tasks.filter(t => t.status === 'done'),
    },

    actions: {
        async fetchAll(params = {}) {
            this.loading = true;
            const res = await taskAPI.getAll(params);
            this.tasks = res.data;
            this.loading = false;
        },

        async fetchOne(id) {
            const res = await taskAPI.getOne(id);
            this.currentTask = res.data;
        },

        async create(data) {
            const res = await taskAPI.create(data);
            this.tasks.unshift(res.data);
            return res.data;
        },

        async complete(id) {
            await taskAPI.complete(id);
            const task = this.tasks.find(t => t.id === id);
            if (task) task.status = 'done';
        },

        async delete(id) {
            await taskAPI.delete(id);
            this.tasks = this.tasks.filter(t => t.id !== id);
        },
    },
});