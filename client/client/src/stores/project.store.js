import { defineStore } from 'pinia';
import { projectAPI } from '../api/index';

export const useProjectStore = defineStore('project', {
    state: () => ({
        projects: [],
        loading:  false,
    }),

    actions: {
        async fetchAll() {
            this.loading = true;
            const res = await projectAPI.getAll();
            this.projects = res.data;
            this.loading = false;
        },

        async create(data) {
            const res = await projectAPI.create(data);
            this.projects.push(res.data);
            return res.data;
        },

        async update(id, data) {
            const res = await projectAPI.update(id, data);
            const idx = this.projects.findIndex(p => p.id === id);
            if (idx !== -1) this.projects[idx] = res.data;
            return res.data;
        },

        async delete(id) {
            await projectAPI.delete(id);
            this.projects = this.projects.filter(p => p.id !== id);
        },
    },
});