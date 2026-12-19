import axios from 'axios';
import { getToken, isEmpty } from '~/utils';
import { _t } from '~/locales';

// 设置接口超时时间
axios.defaults.timeout = 60000;
axios.defaults.baseURL = import.meta.env.VITE_API_URL;

// Request 拦截器
axios.interceptors.request.use(
  (config) => {
    // FormData 由 axios 自动生成 multipart 边界，这里不能覆盖 Content-Type；
    // 其余请求仍按表单提交。
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    } else {
      config.headers['Content-Type'] = 'application/x-www-form-urlencoded';
    }
    // 验证方式
    config.headers.Authorization = 'Bearer ' + getToken();
    // 日志的Request Token
    config.headers.RequestToken = localStorage.getItem('reqtoken');

    return config;
  },
  (err) => {
    return Promise.reject(err);
  },
);

// Response 拦截器
axios.interceptors.response.use(
  (resp) => {
    const data = resp.data;
    // 非0表示错误
    if (data.code) {
      return Promise.reject(data);
    } else {
      return data;
    }
  },
  (err) => {
    const { response } = err;

    if (response) {
      // 所有错误统一为 { code, msg, status } 对象，
      // 避免 5xx 时抛字符串、调用方无法读取 msg。
      const newErr = (key: string) => ({
        code: response.status,
        msg: _t(key, {
          code: response.status,
          text: response.statusText,
          err: err.message,
        }),
        status: response.status,
      });

      if (/^5\d\d$/.test(`${response.status}`)) {
        return Promise.reject(newErr('common.resp_50x'));
      }

      const data = response.data;
      if (!data) {
        return Promise.reject(newErr('common.resp_nodata'));
      }

      if (typeof data === 'object') {
        return Promise.reject({
          code: data.code ?? response.status,
          msg: data.msg || data.message || response.statusText || _t('common.unknown_error'),
          status: response.status,
          data: data.data,
        });
      }

      return Promise.reject(newErr('common.resp_nodata'));
    } else {
      return Promise.reject({
        code: 1,
        msg: 'HTTPERR: ' + (err.message || err || _t('common.unknown_error')),
        status: 0,
        data: err,
      });
    }
  },
);

interface ResponseData<T> {
  code: number;
  msg: string;
  data: T;
  status?: number;
}

const actionToURL = (action = '') => {
  if (isEmpty(action)) {
    return '';
  }

  action = action.trim();
  return action[0] !== '/' ? '/' + action : action;
};

// URL处理
export const request = <T>(action = '', params = {}, type = 'get'): Promise<ResponseData<T>> => {
  const url = actionToURL(action);
  type = type.toLowerCase();
  const config = type === 'get' ? { url, params } : { method: type, url, data: params };

  return axios.request(config);
};

// 单独处理下载操作
export const download = (action = '', params = {}, fileName = '') => {
  const dl = (): Promise<Blob> => {
    return axios.post(actionToURL(action), params, { responseType: 'blob' });
  };

  return dl().then((resp) => {
    // <a download="命运.zip" href="blob:http://url/x-x-x" style="display: none;"></a>
    const link = document.createElement('a');
    link.download = fileName;
    link.style.display = 'none';
    link.href = URL.createObjectURL(resp);

    document.body.appendChild(link);
    link.click();

    // 延迟释放 URL 对象，避免部分浏览器取消下载
    setTimeout(() => {
      URL.revokeObjectURL(link.href);
      document.body.removeChild(link);
    }, 1000);

    return resp;
  });
};
