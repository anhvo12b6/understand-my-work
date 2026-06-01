import { defineStore } from 'pinia';
import { authAPI } from '../api/index';

export const useAuthStore = defineStore('auth', {
    state: () => ({
        user:  null,
        token: localStorage.getItem('token') || null,
    }),

    getters: {
        isLoggedIn: (state) => !!state.token,
    },

    actions: {
        async login(email, password) {
            const res = await authAPI.login({ email, password });
            this.token = res.data.token;
            this.user  = res.data.user;
            localStorage.setItem('token', this.token);
        },

        async register(username, email, password) {
            const res = await authAPI.register({ username, email, password });
            this.token = res.data.token;
            this.user  = res.data.user;
            localStorage.setItem('token', this.token);
        },

        async fetchMe() {
            const res = await authAPI.me();
            this.user = res.data.user;
        },

        logout() {
            this.token = null;
            this.user  = null;
            localStorage.removeItem('token');
        },
    },
});