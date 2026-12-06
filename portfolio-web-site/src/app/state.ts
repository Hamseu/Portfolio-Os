import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
const labels = {
  en: {
    brand: 'Portfolio OS',
    menu: 'Workspace',
    home: 'Home',
    about: 'About me',
    education: 'Education',
    projects: 'Projects',
    language: 'Language',
    gate: 'Access terminal',
    guest: 'Guest mode',
    online: 'Authenticated',
    welcome: 'Welcome to the terminal.',
    intro: 'Sign in with your shared account to open this private portfolio.',
    login: 'Account access',
    name: 'Username',
    password: 'Password',
    enter: 'Sign in',
    busy: 'Signing in…',
    bad: 'Check your username and password.',
    unavailable: 'Connection unavailable. Please try again.',
    limit: 'Too many attempts. Try again in five minutes.',
    logout: 'Sign out',
    loading: 'Loading…',
    retry: 'Try again',
    archive: 'Personal archive',
    locked: 'Locked',
    session: 'Session',
    instrument: 'Terminal display',
    offline: 'Awaiting authentication',
    signoutError: 'Signed out on this device. Server revocation could not be confirmed.',
  },
  ru: {
    brand: 'Portfolio OS',
    menu: 'Рабочая область',
    home: 'Главная',
    about: 'Обо мне',
    education: 'Образование',
    projects: 'Проекты',
    language: 'Язык',
    gate: 'Терминал доступа',
    guest: 'Гостевой режим',
    online: 'Вход выполнен',
    welcome: 'Добро пожаловать в терминал.',
    intro: 'Войдите с общей учётной записью, чтобы открыть личное портфолио.',
    login: 'Вход в аккаунт',
    name: 'Имя пользователя',
    password: 'Пароль',
    enter: 'Войти',
    busy: 'Выполняется вход…',
    bad: 'Проверьте имя пользователя и пароль.',
    unavailable: 'Нет соединения. Попробуйте ещё раз.',
    limit: 'Слишком много попыток. Повторите через пять минут.',
    logout: 'Выйти',
    loading: 'Загрузка…',
    retry: 'Повторить',
    archive: 'Личный архив',
    locked: 'Закрыто',
    session: 'Сеанс',
    instrument: 'Дисплей терминала',
    offline: 'Ожидание входа',
    signoutError: 'Вы вышли на этом устройстве. Отзыв доступа на сервере не подтверждён.',
  },
  kz: {
    brand: 'Portfolio OS',
    menu: 'Жұмыс аймағы',
    home: 'Басты бет',
    about: 'Мен туралы',
    education: 'Білім',
    projects: 'Жобалар',
    language: 'Тіл',
    gate: 'Кіру терминалы',
    guest: 'Қонақ режимі',
    online: 'Кіру расталды',
    welcome: 'Терминалға қош келдіңіз.',
    intro: 'Жеке портфолионы ашу үшін ортақ тіркелгімен кіріңіз.',
    login: 'Тіркелгіге кіру',
    name: 'Пайдаланушы аты',
    password: 'Құпиясөз',
    enter: 'Кіру',
    busy: 'Кіру орындалуда…',
    bad: 'Пайдаланушы аты мен құпиясөзді тексеріңіз.',
    unavailable: 'Байланыс жоқ. Қайталап көріңіз.',
    limit: 'Тым көп әрекет. Бес минуттан кейін қайталаңыз.',
    logout: 'Шығу',
    loading: 'Жүктелуде…',
    retry: 'Қайталау',
    archive: 'Жеке мұрағат',
    locked: 'Жабық',
    session: 'Сеанс',
    instrument: 'Терминал дисплейі',
    offline: 'Кіру күтілуде',
    signoutError:
      'Осы құрылғыда сеанс аяқталды. Серверде қолжетімділіктің тоқтатылғаны расталмады.',
  },
};
export type Language = keyof typeof labels;
export type PageId = 'home' | 'about' | 'education' | 'projects';
export interface Page {
  title: string;
  sections: { heading: string; text: string }[];
  alt: string;
}
@Injectable({ providedIn: 'root' })
export class Workspace {
  private readonly router = inject(Router);
  readonly language = signal<Language>('en');
  readonly t = computed(() => labels[this.language()]);
  private readonly token = signal('');
  readonly signedIn = computed(() => !!this.token());
  readonly notice = signal<'signoutError' | null>(null);
  choose(lang: Language) {
    this.language.set(lang);
    document.documentElement.lang = lang === 'kz' ? 'kk' : lang;
  }
  async login(name: string, password: string) {
    const response = await fetch('/api/index.php?action=login', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, password }),
    });
    if (!response.ok) return response.status;
    const data = await response.json();
    if (typeof data.token !== 'string' || !/^[0-9a-f]{64}$/.test(data.token)) return 503;
    this.notice.set(null);
    this.token.set(data.token);
    return 200;
  }
  async request(action: string, signal?: AbortSignal) {
    const token = this.token();
    if (!token) throw new Error('Unauthorized');
    const res = await fetch('/api/index.php?action=' + action, {
      signal,
      cache: 'no-store',
      headers: { Authorization: 'Bearer ' + token },
    });
    if (token !== this.token()) throw new Error('Session changed');
    if (res.status === 401) this.clear();
    if (!res.ok) throw new Error('Unavailable');
    return res;
  }
  private clear() {
    this.token.set('');
    void this.router.navigateByUrl('/');
  }
  async logout() {
    const token = this.token();
    this.clear();
    try {
      const res = await fetch('/api/index.php?action=logout', {
        method: 'POST',
        cache: 'no-store',
        headers: { Authorization: 'Bearer ' + token },
      });
      if (!res.ok && res.status !== 401) throw new Error();
    } catch {
      if (!this.signedIn()) this.notice.set('signoutError');
    }
  }
}
