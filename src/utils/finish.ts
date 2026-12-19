import { ElMessage, ElMessageBox } from 'element-plus';
import { BookService } from '~/http';
import { _t } from '~/locales';
import type { Book } from '~/models';
import { useOptionsStore } from '~/stores';

export async function openFinishDialog(book: Book) {
  const { id, title } = book;
  if (!id || book.is_finished) return;

  try {
    await ElMessageBox.confirm(_t('book.confirm_finish_book', { title }), title, {
      buttonSize: 'small',
      showClose: false,
      confirmButtonText: _t('common.btn_finish'),
      cancelButtonText: _t('common.btn_cancel'),
      type: 'info',
    });
  } catch {
    return;
  }

  if (book.id !== id || book.is_finished) return;
  try {
    await BookService.finish({ id });
    if (book.id === id) book.is_finished = 1;
    const cachedBook = useOptionsStore().book;
    if (cachedBook?.id === id) cachedBook.is_finished = 1;
    ElMessage.success(_t('book.book_finished_ok'));
  } catch (err: any) {
    ElMessage.error(_t('book.book_finished_error', { err: err.msg || err }));
  }
}
