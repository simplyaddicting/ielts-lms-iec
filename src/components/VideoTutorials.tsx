import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Play,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Clock,
  X,
  BookOpenCheck,
  PlaySquare
} from 'lucide-react';
import { VideoCategory, VideoLesson } from '../types';
import { useApp } from '../context/AppContext';

function toYoutubeEmbed(url?: string): string | null {
  if (!url) return null;
  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/);
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;
  return null;
}

interface VideoTutorialsProps {
  initialVideoId?: string | null;
  onClearInitialVideo?: () => void;
}

const CATEGORIES: { key: VideoCategory; label: string; desc: string }[] = [
  { key: 'Introduction', label: 'Introduction', desc: 'Tổng quan lộ trình & hướng dẫn thao tác phòng thi CBT' },
  { key: 'Reading', label: 'Reading', desc: 'Chiến thuật xử lý các dạng câu hỏi đọc hiểu IELTS' },
  { key: 'Listening', label: 'Listening', desc: 'Mẹo tránh bẫy & kỹ năng bắt từ khóa khi nghe' },
  { key: 'Writing', label: 'Writing', desc: 'Tư duy lập dàn ý, Paraphrase & viết bài chuẩn Band 7.5+' },
  { key: 'Speaking', label: 'Speaking', desc: 'Chiến thuật phát âm, mở rộng ý Part 1–3 & Cue Card Part 2' }
];

export const VideoTutorials: React.FC<VideoTutorialsProps> = ({
  initialVideoId,
  onClearInitialVideo
}) => {
  const { videoLessons, watchedVideoIds, markVideoWatched, toggleWatchedVideo } = useApp();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [activeVideo, setActiveVideo] = useState<VideoLesson | null>(null);
  const [isSimPlaying, setIsSimPlaying] = useState(false);

  useEffect(() => {
    if (initialVideoId) {
      const found = videoLessons.find((v) => v.id === initialVideoId);
      if (found) {
        setActiveVideo(found);
        markVideoWatched(found.id);
      }
      onClearInitialVideo?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialVideoId]);

  const openLesson = (lesson: VideoLesson) => {
    setActiveVideo(lesson);
    setIsSimPlaying(true);
    markVideoWatched(lesson.id);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-950 flex items-center gap-2.5">
            <PlaySquare className="w-6 h-6 text-brand-600" />
            Video hướng dẫn làm bài
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Kho bài giảng chiến thuật do trung tâm IELTS Cô Hòa biên soạn, chia theo từng kỹ năng.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-brand-100 text-xs font-bold text-brand-800 shadow-soft self-start">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          Đã xem {watchedVideoIds.length}/{videoLessons.length} bài giảng
        </div>
      </div>

      {/* Collapsible Sections by Category (matching sketch #7) */}
      <div className="space-y-5">
        {CATEGORIES.map((cat) => {
          const items = videoLessons.filter((v) => v.category === cat.key);
          const isClosed = collapsed[cat.key];
          return (
            <div key={cat.key} className="rounded-2xl bg-white border border-brand-100 shadow-card overflow-hidden">
              <button
                onClick={() => setCollapsed((p) => ({ ...p, [cat.key]: !p[cat.key] }))}
                className="w-full px-6 py-4 flex items-center justify-between hover:bg-brand-50/40 transition-colors text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
                    {isClosed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                  <div>
                    <div className="font-extrabold text-brand-950 text-base flex items-center gap-2">
                      {cat.label}
                      <span className="text-xs font-semibold text-slate-400">({items.length} video)</span>
                    </div>
                    <div className="text-xs text-slate-500">{cat.desc}</div>
                  </div>
                </div>
              </button>

              {!isClosed && (
                <div className="px-6 pb-6 pt-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {items.length === 0 && (
                    <div className="col-span-full rounded-xl bg-slate-50 border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500">
                      Chưa có video hướng dẫn trong mục {cat.label}. Giáo viên có thể đăng video mới tại Quản trị CMS.
                    </div>
                  )}
                  {items.map((vid) => {
                    const watched = watchedVideoIds.includes(vid.id);
                    return (
                      <div
                        key={vid.id}
                        onClick={() => openLesson(vid)}
                        className="cursor-pointer group rounded-2xl border border-brand-100 hover:border-accent-300 overflow-hidden bg-[#FCFBFF] hover:shadow-glow-purple transition-all flex flex-col"
                      >
                        {/* Thumbnail */}
                        <div className={`h-36 bg-gradient-to-br ${vid.thumbnailGradient} p-4 relative flex items-center justify-center`}>
                          <div className="w-12 h-12 rounded-full bg-white/25 backdrop-blur-sm border border-white/40 flex items-center justify-center text-white group-hover:scale-110 group-hover:bg-accent-500 transition-all shadow-lg">
                            <Play className="w-5 h-5 ml-0.5 fill-current" />
                          </div>
                          <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/50 text-white text-[11px] font-bold inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {vid.duration}
                          </span>
                          {watched ? (
                            <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-bold inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Đã xem
                            </span>
                          ) : (
                            <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-accent-500 text-white text-[10px] font-bold">
                              Chưa xem
                            </span>
                          )}
                        </div>
                        <div className="p-4 flex-1 flex flex-col justify-between">
                          <div>
                            <h3 className="font-bold text-sm text-brand-950 group-hover:text-brand-700 leading-snug mb-1.5">
                              {vid.title}
                            </h3>
                            <p className="text-xs text-slate-500 line-clamp-2">{vid.description}</p>
                          </div>
                          <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] font-semibold text-brand-700">
                            Giảng viên: {vid.instructor}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Video Player Modal */}
      {activeVideo &&
        createPortal(
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-brand-950/70 backdrop-blur-sm">
            <div className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-brand-100 max-h-[90vh] flex flex-col">
            {/* Player Viewport */}
            {(() => {
              const ytEmbed = toYoutubeEmbed(activeVideo.embedUrl);
              if (ytEmbed) {
                return (
                  <div className="relative aspect-video bg-black shrink-0">
                    <iframe
                      src={ytEmbed}
                      title={activeVideo.title}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                    <button
                      onClick={() => setActiveVideo(null)}
                      className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 flex items-center justify-center text-white"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                );
              }
              if (activeVideo.embedUrl) {
                return (
                  <div className="relative bg-black shrink-0">
                    <video src={activeVideo.embedUrl} controls className="w-full max-h-80" />
                    <button
                      onClick={() => setActiveVideo(null)}
                      className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 flex items-center justify-center text-white"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                );
              }
              return (
                <div className={`relative h-56 sm:h-72 bg-gradient-to-br ${activeVideo.thumbnailGradient} flex flex-col items-center justify-center text-white p-6 shrink-0`}>
                  <button
                    onClick={() => setActiveVideo(null)}
                    className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/30 hover:bg-black/50 flex items-center justify-center text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setIsSimPlaying(!isSimPlaying)}
                    className="w-16 h-16 rounded-full bg-accent-500 hover:bg-accent-600 flex items-center justify-center shadow-glow-orange transition-transform active:scale-95 mb-3"
                  >
                    <Play className={`w-7 h-7 fill-current ${isSimPlaying ? 'animate-pulse' : 'ml-1'}`} />
                  </button>
                  <div className="text-sm font-bold text-center max-w-lg">{activeVideo.title}</div>
                  <div className="text-xs text-white/80 mt-1">
                    {isSimPlaying ? 'Đang phát bài giảng minh họa (Có thể dán link YouTube trong Admin CMS)' : 'Đã tạm dừng'}
                  </div>
                  <div className="absolute bottom-4 inset-x-6 flex items-center gap-3 text-[11px] font-bold">
                    <span>01:24</span>
                    <div className="flex-1 h-1.5 rounded-full bg-white/25 overflow-hidden">
                      <div className="w-1/3 h-full bg-accent-400 rounded-full" />
                    </div>
                    <span>{activeVideo.duration}</span>
                  </div>
                </div>
              );
            })()}

            {/* Lesson Details */}
            <div className="p-6 overflow-y-auto space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-brand-100 text-brand-700">
                    {activeVideo.category}
                  </span>
                  <span className="ml-2 text-xs text-slate-500 font-medium">
                    Giảng viên: {activeVideo.instructor}
                  </span>
                </div>
                <button
                  onClick={() => toggleWatchedVideo(activeVideo.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                    watchedVideoIds.includes(activeVideo.id)
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {watchedVideoIds.includes(activeVideo.id) ? 'Đã đánh dấu hoàn thành' : 'Đánh dấu đã xem'}
                </button>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">{activeVideo.description}</p>

              <div className="rounded-2xl bg-brand-50/70 border border-brand-100 p-4 space-y-2">
                <div className="text-xs font-extrabold text-brand-900 flex items-center gap-1.5">
                  <BookOpenCheck className="w-4 h-4 text-accent-500" />
                  Nội dung trọng tâm trong video
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                  {activeVideo.keyTakeaways.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              </div>
            </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
