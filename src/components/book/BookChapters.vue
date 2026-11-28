<template>
  <div class="app-page app-page--reader">
    <article class="reader">
      <div class="reader__progress" aria-hidden="true">
        <span :style="{ width: `${progress}%` }" />
      </div>

      <header class="reader__head">
        <p class="reader__crumb">
          <router-link :to="indexUrl">目录</router-link>
          <span class="dot-sep" aria-hidden="true" />
          <span>{{ currentBook.title }}</span>
        </p>
        <h1 class="reader__title" @dblclick="handleEdit(currentChapter.id)">
          {{ currentChapter.title }}
        </h1>
        <p class="reader__meta">
          <span>
            {{ currentBook.title }}
            <template
              v-if="
                currentChapter.volumeTitle &&
                currentChapter.volumeTitle !== currentBook.title
              "
            >
              <span class="dot-sep" aria-hidden="true" />
              {{ currentChapter.volumeTitle }}
            </template>
          </span>
          <span class="reader__keys" aria-label="使用左右方向键翻页">
            <span class="keycap">←</span>
            <span class="keycap">→</span>
          </span>
        </p>
      </header>

      <div class="reader__rule" aria-hidden="true" />

      <div
        class="reader__body"
        @touchstart="onTouchStart"
        @touchmove="onTouchMove"
        @touchend="onTouchEnd"
        @dblclick="onDoubleClick"
        >{{ currentChapter.content }}</div
      >

      <div class="reader__end" aria-hidden="true">
        <span class="seal seal--sm">藏</span>
      </div>

      <nav class="reader__pager" aria-label="章节导航">
        <button
          v-if="prevChap.id"
          class="pager-card"
          type="button"
          @click="handleFlip('right')"
        >
          <span class="pager-card__label">
            <IconoirNavArrowLeft />
            {{ $t('chapter.previous') }}
          </span>
          <span class="pager-card__title">{{ prevChap.title }}</span>
        </button>
        <span v-else />

        <button
          v-if="currentChapter.id"
          class="pager-card pager-card--edit"
          type="button"
          @click="handleEdit(currentChapter.id)"
        >
          <IconoirPageEdit />
          {{ $t('ui.edit_this_chapter') }}
        </button>
        <span v-else />

        <button
          v-if="nextChap.id"
          class="pager-card pager-card--end"
          type="button"
          @click="handleFlip('left')"
        >
          <span class="pager-card__label">
            {{ $t('chapter.next') }}
            <IconoirNavArrowRight />
          </span>
          <span class="pager-card__title">{{ nextChap.title }}</span>
        </button>
        <span v-else />
      </nav>

      <el-button
        v-if="showFlipping"
        class="flip-hint"
        circle
        :icon="flippingIcon"
        aria-label="翻页提示"
      />
    </article>
  </div>
</template>
<script lang="ts" setup>
  import { computed, nextTick, onMounted, ref, watch } from 'vue'
  import {
    useEventListener,
    useMagicKeys,
    useWindowScroll,
  } from '@vueuse/core'
  import { onBeforeRouteUpdate } from 'vue-router'
  import { ElMessage } from 'element-plus'
  import { BookService } from '~/http'
  import {
    intval,
    handleDoubleClick,
    handleTouchEnd,
    handleTouchMove,
    handleTouchStart,
    flippingIcon,
    showFlipping,
  } from '~/utils'
  import { Book, Chapter, setBookInfo, setChapInfo } from '~/models'
  import { useOptionsStore } from '~/stores'

  const gostore = useOptionsStore()
  gostore.headerIndex = 'bookchapters'

  const router = useRouter()
  const route = useRoute()
  const bookid = ref(intval(route.params.book_id))
  const chapterid = ref(intval(route.params.chapter_id))

  const indexUrl = computed(() => `/book/${bookid.value}/index`)

  // 阅读进度
  const { y } = useWindowScroll()
  const docHeight = ref(0)
  const updateDocHeight = () => {
    docHeight.value = document.documentElement.scrollHeight
  }
  const progress = computed(() => {
    const total = docHeight.value - window.innerHeight
    if (total <= 0) return 100
    return Math.min(100, Math.max(0, Math.round((y.value / total) * 100)))
  })


  // 翻页时，更新路由；或者加载带页码的URL
  onBeforeRouteUpdate(async (to, from) => {
    if (
      to.params.chapter_id !== from.params.chapter_id ||
      to.params.book_id !== from.params.book_id
    ) {
      bookid.value = intval(to.params.book_id)
      chapterid.value = intval(to.params.chapter_id)

      getChapter(bookid.value, chapterid.value)
    }
  })

  const currentBook: Book = reactive({
    id: 0,
    title: '',
  })

  // 上一章
  const prevChap: Chapter = reactive({
    id: 0,
    title: '',
  })
  // 下一章
  const nextChap: Chapter = reactive({
    id: 0,
    title: '',
  })
  // 当前章
  const currentChapter = reactive({
    id: 0,
    title: '',
    content: '',
    volume_id: '',
    volumeTitle: '',
  })

  // 翻页
  const flipping = (chapterid: number) => {
    if (chapterid) {
      router.push({
        name: 'bookchapters',
        params: { book_id: bookid.value, chapter_id: chapterid },
      })
    } else {
      router
        .push({ name: 'bookindex', params: { book_id: bookid.value } })
        .then(() => {
          setChapInfo(prevChap)
          setChapInfo(nextChap)
        })
    }
  }

  // 监听翻页的动作
  const handleFlip = (direction: string) => {
    if (direction === 'left') {
      flipping(nextChap.id)
    } else if (direction === 'right') {
      flipping(prevChap.id)
    }
  }

  const onTouchStart = (e: TouchEvent) => {
    handleTouchStart(e)
  }

  const onTouchMove = (e: TouchEvent) => {
    handleTouchMove(e)
  }

  const onTouchEnd = () => {
    handleTouchEnd(handleFlip)
  }

  const onDoubleClick = (e: MouseEvent) => {
    handleDoubleClick(e, handleFlip)
  }

  const handleEdit = (chapterid: number) => {
    router.push({
      name: 'editchapter',
      params: { book_id: bookid.value, chapter_id: chapterid },
    })
  }

  const getBook = (bookid: number) => {
    BookService.getBook({ id: bookid })
      .then((resp) => {
        setBookInfo(currentBook, resp.data)
      })
      .catch((err) => {
        ElMessage.error('CHAPBOOKERR: ' + (err.msg || err))
      })
  }

  // ***************** 章节 ***************** //
  const getChapter = (bookid: number, chapterid: number) => {
    BookService.getChapter({ book_id: bookid, id: chapterid, next: 1 })
      .then((resp) => {
        setChapInfo(prevChap, resp.data.prev)
        setChapInfo(nextChap, resp.data.next)
        setChapInfo(currentChapter, resp.data.current)

        setBookInfo(currentBook, resp.data.book)

        window.scrollTo({ top: 0 })
      })
      .catch((err) => {
        if (err.status === 404) {
          getBook(bookid)
        }
        const msg = err.msg || err
        currentChapter.content = msg
        ElMessage.error('CHAPERR: ' + msg)
      })
  }

  getChapter(bookid.value, chapterid.value)

  watch(
    () => currentChapter.content,
    () => nextTick(updateDocHeight),
  )
  useEventListener(window, 'resize', updateDocHeight)
  onMounted(() => nextTick(updateDocHeight))

  // 前后翻页快捷键
  const keys = useMagicKeys()
  const KeyArrowLeft = keys['ArrowLeft']
  const KeyArrowRight = keys['ArrowRight']
  watch(KeyArrowLeft, (v) => {
    if (v && !gostore.dialogPopup) {
      handleFlip('right')
    }
  })
  watch(KeyArrowRight, (v) => {
    if (v && !gostore.dialogPopup) {
      handleFlip('left')
    }
  })
</script>
