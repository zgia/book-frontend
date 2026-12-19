import { defineComponent, h, markRaw, ref } from 'vue';
import { ElMessage, ElMessageBox, ElRate } from 'element-plus';
import { BookService } from '~/http';
import type { Book } from '~/models';
import { _t } from '~/locales';
import IconStarFilled from '~icons/tabler/star-filled';

/**
 * 弹窗里的星星。
 *
 * 两个坑不能直接用 h(ElRate)：
 * 1. ElRate 只 watch 原始数值 modelValue，传入 rateVal.value 时外部改值不会触发重渲染，
 *    点击后星星不亮、鼠标移开又回到旧分；
 * 2. ElRate 的 icons/colors 默认值是配置了 5 个键的映射，
 *    任何不在对象里的值都取不到图标——0 分时取到 undefined，所有星星被 v-show 隐藏，
 *    于是弹窗看起来“没有星星”。
 * 所以这里用组件包一层：值走 v-model（重渲染可靠），图标显式给默认的三档数组（任何分数都能取到）。
 */
const RateStars = defineComponent({
  name: 'RateStars',
  props: {
    modelValue: {
      type: Number,
      default: 0,
    },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const icons = [markRaw(IconStarFilled), markRaw(IconStarFilled), markRaw(IconStarFilled)];

    return () =>
      h(ElRate, {
        'modelValue': props.modelValue,
        'onUpdate:modelValue': (val: number) => emit('update:modelValue', val),
        icons,
      });
  },
});

/**
 * 图书评分弹窗：点星星选分，确认后写回后端。
 * 图书列表的行内评分、更多菜单，以及图书目录页的更多菜单共用这一处。
 *
 * 成功后会把新的评分写回传入的 book，调用方无需再刷新列表。
 */
export const openRateDialog = (book: Book) => {
  const rateVal = ref(book.rate ?? 0);

  ElMessageBox({
    title: _t('book.msgbox_rate_book_title'),
    message: () =>
      h(RateStars, {
        'modelValue': rateVal.value,
        'onUpdate:modelValue': (val: number) => {
          // 点击时 ElRate 也会把 inner value 一并 emit 上来，统一取值即可
          rateVal.value = Number(val) || 0;
        },
      }),
    customClass: 'small-msgbox-rate',
    center: true,
    buttonSize: 'small',
    showCancelButton: true,
    showClose: false,
    confirmButtonText: _t('common.btn_ok'),
    cancelButtonText: _t('common.btn_cancel'),
    beforeClose: (action, instance, done) => {
      if (action !== 'confirm') {
        done();
        return;
      }

      // 后端把 rate=0 视为“未评分”，不会真正写入；
      // 这里直接拦截，避免用户看到虚假的成功提示。
      if (rateVal.value < 1) {
        ElMessage.warning(_t('book.rate_is_empty'));
        return;
      }

      BookService.rateBook({ id: book.id, rate: rateVal.value })
        .then(() => {
          book.rate = rateVal.value;
          ElMessage.success(
            _t('book.book_rated_ok', {
              title: book.title,
              rate: rateVal.value,
            }),
          );
        })
        .catch((err) => {
          ElMessage.error(_t('book.book_rated_error', { err: err.msg || err }));
        })
        .finally(() => done());
    },
  });
};
