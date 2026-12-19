export interface UserInfo {
  id: number;
  username: string;
  realname: string;
  mobile: string;
  // 权限代码：read / book_download / book_edit / book_delete / comment_create / comment_delete
  permissions: string[];
  is_admin: boolean;
}

export interface UserRecord {
  id: number;
  username: string;
  realname: string;
  mobile: string;
  permissions: string[];
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}
