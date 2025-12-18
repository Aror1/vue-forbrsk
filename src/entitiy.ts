export interface User {
  user_id: number;
  user_login: string;
}

export interface Article {
  article_id: number;
  user_id: number;
  article_title: string;
  article_desc: string;
  date: string;
}