<template>
    <div class="auth-container">
        <div class="auth-box">
            <h1>🧠 Understand My Work</h1>
            <h2>Đăng ký</h2>

            <form @submit.prevent="handleRegister">
                <div class="form-group">
                    <label>Tên hiển thị</label>
                    <input
                        v-model="form.username"
                        type="text"
                        placeholder="Nguyễn Văn A"
                        required
                    />
                </div>

                <div class="form-group">
                    <label>Email</label>
                    <input
                        v-model="form.email"
                        type="email"
                        placeholder="email@example.com"
                        required
                    />
                </div>

                <div class="form-group">
                    <label>Mật khẩu</label>
                    <input
                        v-model="form.password"
                        type="password"
                        placeholder="••••••••"
                        required
                    />
                </div>

                <p v-if="error" class="error">{{ error }}</p>

                <button type="submit" :disabled="loading">
                    {{ loading ? 'Đang đăng ký...' : 'Đăng ký' }}
                </button>
            </form>

            <p class="switch">
                Đã có tài khoản?
                <router-link to="/login">Đăng nhập</router-link>
            </p>
        </div>
    </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth.store';

const router    = useRouter();
const authStore = useAuthStore();

const form = ref({ username: '', email: '', password: '' });
const error   = ref('');
const loading = ref(false);

const handleRegister = async () => {
    try {
        loading.value = true;
        error.value   = '';
        await authStore.register(form.value.username, form.value.email, form.value.password);
        router.push('/dashboard');
    } catch (err) {
        error.value = err.response?.data?.message || 'Đăng ký thất bại';
    } finally {
        loading.value = false;
    }
};
</script>

<style scoped>
.auth-container {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #f5f5f5;
}
.auth-box {
    background: white;
    padding: 40px;
    border-radius: 12px;
    box-shadow: 0 2px 16px rgba(0,0,0,0.08);
    width: 100%;
    max-width: 400px;
}
h1 { font-size: 20px; margin-bottom: 4px; }
h2 { font-size: 24px; margin-bottom: 24px; color: #333; }
.form-group { margin-bottom: 16px; }
label { display: block; font-size: 14px; color: #555; margin-bottom: 6px; }
input {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid #ddd;
    border-radius: 8px;
    font-size: 14px;
    outline: none;
    box-sizing: border-box;
}
input:focus { border-color: #534AB7; }
button {
    width: 100%;
    padding: 12px;
    background: #534AB7;
    color: white;
    border: none;
    border-radius: 8px;
    font-size: 15px;
    cursor: pointer;
    margin-top: 8px;
}
button:disabled { opacity: 0.6; cursor: not-allowed; }
.error { color: #e24b4a; font-size: 13px; margin-bottom: 8px; }
.switch { text-align: center; margin-top: 16px; font-size: 14px; color: #666; }
.switch a { color: #534AB7; text-decoration: none; font-weight: 500; }
</style>