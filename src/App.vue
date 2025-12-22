<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue';
import { Axios } from 'axios';
import type { Article, User } from './entitiy';

const articles = ref<Article[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);
const modalOpen = ref(false);
const isAuthenticated = ref(false);
const user = ref(null);

const authForm = reactive({
  login: '',
  password: '',
});

const articleForm = reactive({
  article_user_id: 1,
  article_title: '',
  article_desc: '',
  date: new Date().toISOString().split('T')[0],
});

const filters = reactive({
  author: '',
  dateFrom: '',
  dateTo: '',
});

const openModal = () => {
  modalOpen.value = true;
  error.value = null;
};

const closeModal = () => {
  modalOpen.value = false;
  authForm.login = '';
  authForm.password = '';
  error.value = null;
};

const fetchProfile = async () => {
  try {
    const res = await fetch('/api/auth/me', {
      credentials: 'include'
    });

    if (res.ok) {
      user.value = await res.json();
      isAuthenticated.value = true;
    } else {
      user.value = null;
      isAuthenticated.value = false;
    }
  } catch (error) {
    console.error('Ошибка загрузки профиля:', error);
    user.value = null;
    isAuthenticated.value = false;
  }
};
const applyFilters = () => {
  let result = [...articles.value];
  if (filters.author) {
    const id = parseInt(filters.author, 10);
    if (!isNaN(id)) result = result.filter(a => a.user_id === id);
  }
  if (filters.dateFrom) result = result.filter(a => a.date >= filters.dateFrom);
  if (filters.dateTo) result = result.filter(a => a.date <= filters.dateTo);
  articles.value = result;
};

const loadArticles = async () => {
  loading.value = true;
  try {
    const res = await fetch('/api/articles/findAll', { credentials: 'include' });
    if (res.ok) {
      articles.value = await res.json();
      applyFilters();
    }
  } catch (err) {
    error.value = 'Не удалось загрузить статьи';
  } finally {
    loading.value = false;
  }
};

const login = async () => {
  if (!authForm.login.trim() || !authForm.password.trim()) {
    alert('Поля пустые');
    return;
  }
  try {
    const res = await fetch('api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        login: authForm.login,
        password: authForm.password,
      }),
    });

    if (res.ok) {
      isAuthenticated.value = true;
      closeModal();
      loadArticles();
      fetchProfile();
      alert('Вы успешно вошли в систему!');
    } else {
      error.value = 'Неверный логин или пароль';
    }
  } catch (err) {
    error.value = 'Ошибка подключения к серверу';
  }
};

const logout = async () => {
  try {
    await fetch('api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
    isAuthenticated.value = false;
    alert('Вы успешно вышли из системы.');
  } catch (err) {
    console.error('Ошибка выхода:', err);
    isAuthenticated.value = false;
    alert('Произошла ошибка при выходе.');
  }
};

const createArticle = async () => {
  if (!isAuthenticated.value) {
    openModal();
    return;
  }
  if (!articleForm.article_title.trim() || !articleForm.article_desc.trim()) {
    alert('Поля пустые');
    return;
  }
  const selectedDateStr = articleForm.date;
  if (!selectedDateStr) {
    alert('Дата не указана');
    return;
  }
  const selectedDate = new Date(selectedDateStr);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  if (selectedDate > now) {
    alert('Нельзя указывать дату из будущего');
    return;
  }
  const res = await fetch('/api/articles/create', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(articleForm),
  });
  if (res.ok) {
    articleForm.article_title = '';
    articleForm.article_desc = '';
    articleForm.date = new Date().toISOString().split('T')[0];
    await loadArticles();
    alert('Статья успешно создана!');
  } else {
    const errMsg = await res.text();
    alert('Ошибка создания статьи: ' + (errMsg || 'неизвестная ошибка'));
  }
};

const updateArticle = async (id: number) => {
  if (!isAuthenticated.value) {
    openModal();
    return;
  }
  const title = prompt('Новый заголовок:');
  if (title === null) return;
  const desc = prompt('Новое описание:');
  if (desc === null) return;

  const res = await fetch(`/api/articles/update/${id}`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ article_title: title, article_desc: desc }),
  });

  if (res.ok) {
    await loadArticles();
    alert('Статья успешно обновлена!');
  } else {
    alert('Не удалось обновить статью.');
  }
};

const deleteArticle = async (id: number) => {
  if (!isAuthenticated.value) {
    openModal();
    return;
  }
  if (!confirm('Удалить статью? Это действие нельзя отменить.')) return;

  const res = await fetch(`/api/articles/delete/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  });

  if (res.ok) {
    await loadArticles();
    alert('Статья успешно удалена.');
  } else {
    alert('Не удалось удалить статью.');
  }
};

onMounted(async () => {
  await fetchProfile()
  await loadArticles()
});
</script>

<template>
  <div id="app">
    <header class="site-header">
      <div class="container">
        <div class="header-content">
          <h1 class="logo">Статьи</h1>
          <nav class="nav">
            <a href="#" class="nav-link">Главная</a>
            <div v-if="isAuthenticated">
              <button @click="logout" class="btn-auth">Выйти</button>
            </div>
            <div v-else>
              <button @click="openModal" class="btn-auth">Войти</button>
            </div>
          </nav>
        </div>
      </div>
    </header>

    <main class="site-main">
      <div class="container">
        <section v-if="isAuthenticated" class="create-section">
          <div class="card">
            <h2>Новая статья</h2>
            <div class="form-group">
              <input v-model="articleForm.article_title" placeholder="Заголовок" class="form-control" />
              <textarea v-model="articleForm.article_desc" placeholder="Описание..." class="form-control"
                rows="4"></textarea>
              <input v-model="articleForm.date" type="date" class="form-control" />
            </div>
            <button @click="createArticle" class="btn btn-primary">Создать статью</button>
          </div>
        </section>

        <section class="filters-section">
          <div class="card">
            <h3>Фильтры</h3>
            <div class="form-group">
              <input v-model="filters.author" placeholder="ID автора" type="number" @input="applyFilters"
                class="form-control" />
              <input v-model="filters.dateFrom" type="date" @input="applyFilters" class="form-control" />
              <input v-model="filters.dateTo" type="date" @input="applyFilters" class="form-control" />
            </div>
          </div>
        </section>

        <!-- статьи -->
        <section class="articles-section">
          <h2>Все статьи</h2>
          <div v-if="loading" class="text-center">...</div>
          <div v-else-if="articles.length === 0" class="text-center">Нет статей</div>
          <div v-else class="articles-grid">
            <div v-for="article in articles" :key="article.article_id" class="card article-card">
              <h3>{{ article.article_title }}</h3>
              <p class="article-desc">{{ article.article_desc }}</p>
              <div class="article-meta">
                <span>Автор: ID {{ article.user_id }}</span>
                <span>Дата: {{ article.date }}</span>
              </div>
              <div v-if="isAuthenticated" class="article-actions">
                <button @click="updateArticle(article.article_id)" class="btn btn-sm">Изменить</button>
                <button @click="deleteArticle(article.article_id)" class="btn btn-sm btn-danger">Удалить</button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>

    <footer class="site-footer">
      <div class="container">
      </div>
    </footer>

    <div v-if="modalOpen" class="modal-overlay" @click="closeModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h2>Вход в систему</h2>
          <button class="modal-close" @click="closeModal">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <input v-model="authForm.login" placeholder="Логин" class="form-control" />
            <input v-model="authForm.password" placeholder="Пароль" type="password" class="form-control" />
          </div>
          <button @click="login" class="btn btn-primary" style="width: 100%">Войти</button>
          <p v-if="error" class="text-error">{{ error }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
:root {
  --bg: #ffffff;
  --text: #1f2937;
  --text-light: #6b7280;
  --primary: #7e22ce;
  --primary-hover: #6b21a8;
  --danger: #dc2626;
  --border: #e5e7eb;
  --card-bg: #ffffff;
  --shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background-color: #f9fafb;
  color: var(--text);
  line-height: 1.6;
}

.container {
  width: 100%;
  max-width: 900px;
  margin: 0 auto;
  padding: 0 20px;
}

/* Header */
.site-header {
  background-color: var(--bg);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  position: sticky;
  top: 0;
  z-index: 100;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 0;
}

.logo {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--primary);
  margin: 0;
}

.nav {
  display: flex;
  align-items: center;
  gap: 20px;
}

.nav-link {
  text-decoration: none;
  color: var(--text);
  font-weight: 500;
  transition: color 0.2s;
}

.nav-link:hover {
  color: var(--primary);
}

.btn-auth {
  padding: 8px 16px;
  background: var(--primary);
  color: black;
  border: none;
  border-radius: 6px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-auth:hover {
  background: var(--primary-hover);
}

/* Main */
.site-main {
  padding: 40px 0;
}

.card {
  background: var(--card-bg);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 24px;
  margin-bottom: 24px;
  box-shadow: var(--shadow);
}

h2 {
  margin-top: 0;
  margin-bottom: 20px;
  font-size: 1.5rem;
  color: var(--text);
}

h3 {
  margin: 0 0 12px 0;
  font-size: 1.25rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 20px;
}

.form-control {
  padding: 10px 14px;
  border: 1px solid var(--border);
  border-radius: 6px;
  font-size: 1rem;
  transition: border-color 0.2s;
}

.form-control:focus {
  outline: none;
  border-color: var(--primary);
}

.text-error {
  color: var(--danger);
  margin-top: 8px;
  text-align: center;
}

.btn {
  padding: 10px 16px;
  border: none;
  border-radius: 6px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-primary {
  background: var(--primary);
  color: black;
}

.btn-primary:hover {
  background: var(--primary-hover);
}

.btn-sm {
  padding: 6px 12px;
  font-size: 0.9rem;
}

.btn-danger {
  background: var(--danger);
}

.btn-danger:hover {
  background: #b91c1c;
}

.articles-grid {
  display: grid;
  gap: 20px;
}

.article-desc {
  color: var(--text-light);
  margin: 12px 0;
}

.article-meta {
  display: flex;
  justify-content: space-between;
  color: var(--text-light);
  font-size: 0.9rem;
  margin: 12px 0;
}

.article-actions {
  display: flex;
  gap: 10px;
  margin-top: 16px;
}

.text-center {
  text-align: center;
  padding: 32px;
  color: var(--text-light);
}

.site-footer {
  background-color: var(--bg);
  border-top: 1px solid var(--border);
  padding: 24px 0;
  margin-top: 40px;
}

.site-footer .container {
  text-align: center;
  color: var(--text-light);
  font-size: 0.9rem;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 12px;
  width: 90%;
  max-width: 400px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
  overflow: hidden;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid var(--border);
}

.modal-header h2 {
  margin: 0;
  font-size: 1.25rem;
}

.modal-close {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: var(--text-light);
}

.modal-close:hover {
  color: var(--text);
}

.modal-body {
  padding: 20px;
}

@media (max-width: 768px) {
  .header-content {
    flex-direction: column;
    gap: 16px;
  }

  .nav {
    flex-wrap: wrap;
    justify-content: center;
  }

  .articles-grid {
    grid-template-columns: 1fr;
  }
}
</style>