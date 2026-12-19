<template>
  <div class="app-page app-page--reader">
    <article ref="readerArticle" class="reader">
      <div class="reader__progress" aria-hidden="true">
        <span :style="{ width: `${progress}%` }" />
      </div>

      <header class="reader__head">
        <p class="reader__crumb">
          <router-link :to="indexUrl">目录</router-link>
          <span class="dot-sep" aria-hidden="true" />
          <span>{{ currentBook.title }}</span>
        </p>
        <h1 class="reader__title">{{ currentVolume.title }}</h1>
        <p class="reader__meta">
          <span>{{ $t('ui.read_volume') }}</span>
        </p>
      </header>

      <div class="reader__rule" aria-hidden="true" />

      <div ref="readerBody" class="reader__body">
        <template v-if="mixedChapters.length">
          <section v-for="(chapter, index) in mixedChapters" :key="index">
            <h2>{{ chapter.title }}</h2>
            <MarkdownContent
              v-if="chapter.content_format === 'markdown'"
              :source="chapter.content"
            />
            <template v-else>
              <p
                v-for="(line, lineIndex) in chapter.paragraphs"
                :key="lineIndex"
                class="reader-paragraph"
                :class="{ 'is-blank': !line.trim() }"
                >{{ line }}</p
              >
            </template>
          </section>
        </template>
        <template v-else>
          <p
            v-for="(line, index) in paragraphs"
            :key="index"
            class="reader-paragraph"
            :class="{ 'is-blank': !line.trim() }"
            >{{ line }}</p
          >
        </template>
      </div>

      <div class="reader__end" aria-hidden="true">
        <BrandMark class="reader__end__seal" :size="22" />
      </div>
    </article>
  </div>
</template>
<script lang="ts" setup>
  import { computed, nextTick, onMounted, ref, watch } from 'vue';
  import { useEventListener, useResizeObserver, useWindowScroll } from '@vueuse/core';
  import { ElMessage } from 'element-plus';
  import BrandMark from '~/components/ui/BrandMark.vue';
  import MarkdownContent from './MarkdownContent.vue';
  import { loadBookReading } from '~/composables/bookReading';
  import { useReadingPosition } from '~/composables/readingPosition';
  import { BookService } from '~/http';
  import { intval } from '~/utils';
  import { Book, Volume, setBookInfo } from '~/models';
  import type { Chapter } from '~/models';
  import { useOptionsStore, useUserStore } from '~/stores';

  const gostore = useOptionsStore();
  const user = useUserStore();
  gostore.headerIndex = 'volumechapter';

  const route = useRoute();
  const bookid = ref(intval(route.params.book_id));
  const volumeid = ref(intval(route.params.volume_id));
  const indexUrl = computed(() => `/book/${bookid.value}/index`);

  const { y } = useWindowScroll();
  const readerArticle = ref<HTMLElement | null>(null);
  const readerBody = ref<HTMLElement | null>(null);
  const readingPosition = useReadingPosition(readerBody);
  const docHeight = ref(0);
  const updateDocHeight = () => {
    docHeight.value = document.documentElement.scrollHeight;
  };
  useResizeObserver(readerArticle, updateDocHeight);
  const progress = computed(() => {
    const total = docHeight.value - window.innerHeight;
    if (total <= 0) return 100;
    return Math.min(100, Math.max(0, Math.round((y.value / total) * 100)));
  });

  const currentBook: Book = reactive({
    id: 0,
    title: '',
  });

  const currentVolume: Volume = reactive({
    id: 0,
    title: '',
  });

  const volContent = ref('');
  const chapters = ref<Pick<Chapter, 'title' | 'content' | 'content_format'>[]>([]);
  const splitParagraphs = (content?: string) => (content ? content.split(/\r\n|\r|\n/) : []);
  const paragraphs = computed(() =>
    splitParagraphs(
      volContent.value ||
        chapters.value
          .map((chapter) => `${chapter.title}\n\n${chapter.content ?? ''}\n\n`)
          .join(''),
    ),
  );
  const mixedChapters = computed(() =>
    chapters.value.some((chapter) => chapter.content_format === 'markdown')
      ? chapters.value.map((chapter) => ({
          ...chapter,
          paragraphs: splitParagraphs(chapter.content),
        }))
      : [],
  );

  const getBook = (bookid: number) =>
    BookService.getBook({ id: bookid })
      .then((resp) => {
        setBookInfo(currentBook, resp.data);
      })
      .catch((err) => {
        ElMessage.error('VOLCONTERR: ' + (err.msg || err));
      });

  const getVolume = (bookid: number, volumeid: number) =>
    BookService.getVolume({ book_id: bookid, id: volumeid })
      .then((resp) => {
        currentVolume.title = resp.data.title;
        currentVolume.id = resp.data.id;
      })
      .catch((err) => {
        ElMessage.error('VOLCONTERR: ' + (err.msg || err));
      });

  // ***************** 章节 ***************** //
  let volumeRequest = 0;
  const getVolumeChapters = (bookid: number, volumeid: number, resume: boolean) => {
    const request = ++volumeRequest;
    const header = Promise.all([getBook(bookid), getVolume(bookid, volumeid)]);
    const reading = loadBookReading(user.user?.id ?? 0, bookid).catch(() => undefined);
    BookService.getVolumeChapters({ book_id: bookid, id: volumeid })
      .then(async (resp) => {
        if (request !== volumeRequest) return;

        chapters.value = resp.data.chapters ?? [];
        volContent.value = resp.data.content ?? '';

        await header;
        const saved = resume ? (await reading)?.position : undefined;
        await nextTick();
        if (request !== volumeRequest) return;

        readingPosition.start(bookid, { kind: 'volume', id: volumeid }, saved);
      })
      .catch((err) => {
        if (request !== volumeRequest) return;

        const msg = err.msg || err;
        ElMessage.error('VOLCONTERR: ' + msg);
      });
  };

  getVolumeChapters(bookid.value, volumeid.value, route.query.resume === '1');

  watch([volContent, chapters], () => nextTick(updateDocHeight));
  useEventListener(window, 'resize', updateDocHeight);
  onMounted(() => nextTick(updateDocHeight));

  // 同一组件内切换书/卷时（路由参数变化）重新加载
  watch(
    [() => route.params.book_id, () => route.params.volume_id, () => route.query.resume],
    ([bookId, volumeId, resume]) => {
      if (route.name !== 'volumechapters') return;

      readingPosition.stop();
      bookid.value = intval(bookId);
      volumeid.value = intval(volumeId);

      volContent.value = '';
      chapters.value = [];
      currentVolume.id = 0;
      currentVolume.title = '';

      getVolumeChapters(bookid.value, volumeid.value, resume === '1');
    },
  );

  onBeforeUnmount(() => {
    volumeRequest++;
  });
</script>
