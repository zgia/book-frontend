import { ref } from 'vue';

// 移动端导航抽屉是否打开（页头与外壳共享）
export const mobileNavOpen = ref(false);

export const openMobileNav = () => {
  mobileNavOpen.value = true;
};

export const closeMobileNav = () => {
  mobileNavOpen.value = false;
};
