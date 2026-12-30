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
  PlaySquare,
  Lock
} from 'lucide-react';
import { PaidPlanId, VideoCategory, VideoLesson } from '../types';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useSubscription } from '../context/SubscriptionContext';
import { canWatchVideoLesson } from '../utils/subscriptionConfig';
import { VIDEO_CATEGORY_PALETTE } from '../utils/skillTheme';

function toYoutubeEmbed(url?: string): string | null {
  if (!url) return null;
  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/);
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;
  return null;
}

interface VideoTutorialsProps {
  initialVideoId?: string | null;
  onClearInitialVideo?: () => void;
  onRequestUpgrade?: (planId?: PaidPlanId) => void;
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
  onClearInitialVideo,
  onRequestUpgrade
}) => {
  const { user } = useAuth();
  const { subscription, effectivePlanId } = useSubscription();
  const { videoLessons, watchedVideoIds, markVideoWatched, toggleWatchedVideo } = useApp();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [activeVideo, setActiveVideo] = useState<VideoLesson | null>(null);
  const [isSimPlaying, setIsSimPlaying] = useState(false);

  const hasFullVideoAccess =
    user?.role === 'admin' ||
    user?.role === 'teacher' ||
    effectivePlanId === 'combo_all' ||
    effectivePlanId === 'video_study';

  useEffect(() => {
    if (initialVideoId) {
      const idx = videoLessons.findIndex((v) => v.id === initialVideoId);
      const found = idx >= 0 ? videoLessons[idx] : undefined;
      if (found) {
        if (canWatchVideoLesson(idx, subscription, user?.role)) {
          setActiveVideo(found);
          markVideoWatched(found.id);
        } else {
          onRequestUpgrade?.('video_study');
        }
      }
      onClearInitialVideo?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialVideoId]);

  const openLesson = (lesson: VideoLesson, globalIndex: number) => {
    if (!canWatchVideoLesson(globalIndex, subscription, user?.role)) {
      onRequestUpgrade?.('video_study');
      return;
    }
    setActiveVideo(lesson);
    setIsSimPlaying(true);
    markVideoWatched(lesson.id);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] leading-[1.2] font-medium text-[#1F1B16] flex items-center gap-2.5">
            <PlaySquare className="w-5 h-5 text-[#5B21B6]" strokeWidth={1.5} />
            Video hướng dẫn làm bài
          </h1>
          <p className="text-[14px] text-[#5E554A] mt-1">
            Kho bài giảng chiến thuật do trung tâm IELTS Cô Hòa biên soạn theo từng kỹ năng
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FDFBF7] border border-[#1F1B16]/[0.08] text-[12px] font-mono tabular-nums text-[#5E554A] self-start">
          <CheckCircle2 className="w-4 h-4 text-[#16A34A]" strokeWidth={1.5} />
          Đã xem {watchedVideoIds.length}/{videoLessons.length} bài giảng
        </div>
      </div>

      {/* Collapsible Sections by Category */}
      <div className="space-y-4">
        {CATEGORIES.map((cat) => {
          const items = videoLessons.filter((v) => v.category === cat.key);
          const isClosed = collapsed[cat.key];
          const catPalette = VIDEO_CATEGORY_PALETTE[cat.key];
          return (
            <div key={cat.key} className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] shadow-card overflow-hidden">
              <button
                onClick={() => setCollapsed((p) => ({ ...p, [cat.key]: !p[cat.key] }))}
                className="w-full px-6 py-4 flex items-center justify-between hover:bg-[#EFE9DF]/40 transition-colors duration-150 text-left"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center border border-[#1F1B16]/[0.06]"
                    style={{ backgroundColor: catPalette.bg, color: catPalette.ink }}
                  >
                    {isClosed
                      ? <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
                      : <ChevronDown className="w-4 h-4" strokeWidth={1.5} />}
                  </div>
                  <div>
                    <div className="font-medium text-[#1F1B16] text-[15px] flex items-center gap-2">
                      {cat.label}
                      <span className="text-[12px] font-mono tabular-nums text-[#7B7266]">({items.length} video)</span>
                    </div>
                    <div className="text-[13px] text-[#5E554A]">{cat.desc}</div>
                  </div>
                </div>
              </button>

              {!isClosed && (
                <div className="px-6 pb-6 pt-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {items.length === 0 && (
                    <div className="col-span-full rounded-xl bg-[#F7F4EE] border border-dashed border-[#1F1B16]/[0.12] p-5 text-center text-[13px] text-[#7B7266]">
                      Chưa có video hướng dẫn trong mục {cat.label}. Giáo viên có thể đăng video mới tại Quản trị CMS.
                    </div>
                  )}
                  {items.map((vid) => {
                    const globalIdx = videoLessons.findIndex((v) => v.id === vid.id);
                    const allowed = canWatchVideoLesson(globalIdx, subscription, user?.role);
                    const watched = watchedVideoIds.includes(vid.id);
                    const isFreeSample = !hasFullVideoAccess && globalIdx === 0;
                    return (
                      <button
                        type="button"
                        key={vid.id}
                        onClick={() => openLesson(vid, globalIdx)}
                        className={`text-left group rounded-xl border border-[#1F1B16]/[0.08] overflow-hidden bg-[#F7F4EE]/60 hover:bg-[#EFE9DF]/50 transition-colors duration-150 flex flex-col ${
                          !allowed ? 'opacity-80' : ''
                        }`}
                      >
                        {/* Thumbnail */}
                        <div
                          className="h-32 p-3 relative flex items-center justify-center border-b border-[#1F1B16]/[0.06]"
                          style={{ backgroundColor: catPalette.bg }}
                        >
                          <div
                            className="w-10 h-10 rounded-full bg-[#FDFBF7] border border-[#1F1B16]/[0.12] flex items-center justify-center transition-colors duration-150"
                            style={{ color: allowed ? catPalette.ink : '#7B7266' }}
                          >
                            {allowed ? (
                              <Play className="w-4 h-4 ml-0.5 fill-current" strokeWidth={1.5} />
                            ) : (
                              <Lock className="w-4 h-4" strokeWidth={1.5} />
                            )}
                          </div>
                          <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-[#1F1B16]/80 text-white text-[11px] font-mono tabular-nums inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" strokeWidth={1.5} /> {vid.duration}
                          </span>
                          {!allowed ? (
                            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#1F1B16]/80 text-white text-[11px] font-medium inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" strokeWidth={1.5} /> Cần gói Học Video
                            </span>
                          ) : isFreeSample ? (
                            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#5B21B6] text-white text-[11px] font-medium">
                              Xem thử miễn phí
                            </span>
                          ) : watched ? (
                            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#16A34A] text-white text-[11px] font-medium inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" strokeWidth={1.5} /> Đã xem
                            </span>
                          ) : (
                            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#FDFBF7] border border-[#1F1B16]/[0.1] text-[#5E554A] text-[11px] font-medium">
                              Chưa xem
                            </span>
                          )}
                        </div>
                        <div className="p-4 flex-1 flex flex-col justify-between w-full">
                          <div>
                            <h2 className="font-medium text-[14px] text-[#1F1B16] leading-snug mb-1.5">
                              {vid.title}
                            </h2>
                            <p className="text-[12px] text-[#5E554A] line-clamp-2">{vid.description}</p>
                          </div>
                          <div className="mt-3 pt-2.5 border-t border-[#1F1B16]/[0.06] text-[12px] text-[#7B7266]">
                            Giảng viên: {vid.instructor}
                          </div>
                        </div>
                      </button>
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
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-[#1F1B16]/50 backdrop-blur-[2px]">
            <div className="bg-[#FDFBF7] rounded-2xl max-w-3xl w-full overflow-hidden shadow-floating border border-[#1F1B16]/[0.08] max-h-[90vh] flex flex-col">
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
                      className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-black/60 hover:bg-black/80 flex items-center justify-center text-white"
                    >
                      <X className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>
                );
              }
              if (activeVideo.embedUrl) {
                return (
                  <div className="relative bg-black shrink-0">
                    <video
                      src={activeVideo.embedUrl}
                      controls
                      controlsList="nodownload"
                      disablePictureInPicture
                      onContextMenu={(event) => event.preventDefault()}
                      className="w-full max-h-80"
                    />
                    <button
                      onClick={() => setActiveVideo(null)}
                      className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-black/60 hover:bg-black/80 flex items-center justify-center text-white"
                    >
                      <X className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>
                );
              }
              return (
                <div className="relative h-56 sm:h-72 bg-[#1F1B16] flex flex-col items-center justify-center text-white p-6 shrink-0">
                  <button
                    onClick={() => setActiveVideo(null)}
                    className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors duration-150"
                  >
                    <X className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                  <button
                    onClick={() => setIsSimPlaying(!isSimPlaying)}
                    className="w-14 h-14 rounded-full bg-[#5B21B6] hover:bg-[#4C1D95] flex items-center justify-center transition-colors duration-150 mb-3"
                  >
                    <Play className="w-6 h-6 fill-current ml-0.5" strokeWidth={1.5} />
                  </button>
                  <div className="text-[14px] font-medium text-center max-w-lg">{activeVideo.title}</div>
                  <div className="text-[12px] text-white/70 mt-1">
                    {isSimPlaying ? 'Đang phát bài giảng minh họa (Có thể dán link YouTube trong Admin CMS)' : 'Đã tạm dừng'}
                  </div>
                  <div className="absolute bottom-4 inset-x-6 flex items-center gap-3 text-[11px] font-mono tabular-nums">
                    <span>01:24</span>
                    <div className="flex-1 h-1 rounded-full bg-white/20 overflow-hidden">
                      <div className="w-1/3 h-full bg-[#A78BFA] rounded-full" />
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
                  <span className="text-[12px] font-mono text-[#5B21B6]">
                    {activeVideo.category}
                  </span>
                  <span className="ml-2 text-[12px] text-[#7B7266]">
                    · Giảng viên: {activeVideo.instructor}
                  </span>
                </div>
                <button
                  onClick={() => toggleWatchedVideo(activeVideo.id)}
                  className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] font-medium border transition-colors duration-150 ${
                    watchedVideoIds.includes(activeVideo.id)
                      ? 'bg-[#16A34A]/[0.08] border-[#16A34A]/25 text-[#16A34A]'
                      : 'bg-[#F7F4EE] border-[#1F1B16]/[0.1] text-[#5E554A] hover:text-[#1F1B16]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
                  {watchedVideoIds.includes(activeVideo.id) ? 'Đã hoàn thành' : 'Đánh dấu đã xem'}
                </button>
              </div>

              <p className="text-[14px] text-[#5E554A] leading-relaxed">{activeVideo.description}</p>

              <div className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-4 space-y-2">
                <div className="text-[13px] font-medium text-[#1F1B16] flex items-center gap-1.5">
                  <BookOpenCheck className="w-4 h-4 text-[#5B21B6]" strokeWidth={1.5} />
                  Nội dung trọng tâm trong video
                </div>
                <ul className="space-y-1.5 text-[13px] text-[#5E554A] list-disc pl-4">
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
