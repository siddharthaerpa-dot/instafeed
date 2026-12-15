export type MediaType = 'photo' | 'video';

export type ContentRating = 'normal' | '18+';

export type RatingFilter = 'all' | 'normal' | '18+';

export interface Person {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string;
  bio?: string | null;
}

export interface Comment {
  id: string;
  nickname: string;
  message: string;
  timestamp: string;
}

export interface Post {
  id: string;
  personId: string;
  mediaType: MediaType;
  mediaUrl: string;
  storagePath?: string | null;
  rating: ContentRating;
  caption: string;
  timestamp: string;
  likes: number;
  likedByMe: boolean;
  comments: Comment[];
}
