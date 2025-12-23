
import React from 'react';
import { FortuneResult } from '../types';

interface ShareModalProps {
  result: FortuneResult;
  image: string;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ result, image, onClose }) => {
  // 使用本地二维码文件路径，由用户自行配置该文件
  const qrCodePath = './qrcode.png';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/95 backdrop-blur-xl animate-fadeIn">
      <div className="absolute top-6 right-6 z-10">
        <button 
          onClick={onClose}
          className="w-12 h-12 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors border border-white/10"
        >
          <span className="text-xl">✕</span>
        </button>
      </div>
      
      <div className="w-full max-w-[360px] bg-slate-950 border border-amber-500/30 rounded-[2.5rem] overflow-hidden shadow-[0_0_80px_rgba(217,119,6,0.4)] flex flex-col relative">
        {/* Poster Content - Optimized for Mobile Screenshots */}
        <div className="p-8 flex-grow space-y-8 text-center">
          <div className="flex justify-center">
            <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-amber-600 to-yellow-300 flex items-center justify-center text-black font-black text-xl shadow-lg border-2 border-amber-900/20">
              天
            </div>
          </div>
          
          <div className="space-y-2">
            <h2 className="text-2xl font-black tracking-[0.4em] text-white">天机命理签</h2>
            <p className="text-[10px] text-amber-500/60 tracking-[0.5em] font-bold uppercase">Heavenly Secret Oracle</p>
          </div>
          
          <div className="relative w-44 h-44 mx-auto">
            <div className="absolute inset-0 border-2 border-amber-500/20 rounded-full animate-[ping_3s_ease-in-out_infinite]" />
            <div className="w-full h-full rounded-full overflow-hidden border-4 border-amber-500/40 p-1.5 bg-slate-900 shadow-inner">
              <img src={image} className="w-full h-full object-cover rounded-full grayscale contrast-125" alt="User" />
            </div>
            <div className="absolute -bottom-1 -right-1 bg-gradient-to-br from-amber-400 to-amber-600 text-black font-black text-2xl px-4 py-2 rounded-2xl shadow-2xl border border-amber-200/50">
              {result.eventAnalysis.score}
            </div>
          </div>

          <div className="space-y-4 px-2">
            <div className="flex items-center gap-3 opacity-30">
              <div className="h-px bg-amber-500 flex-grow"></div>
              <span className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">断语</span>
              <div className="h-px bg-amber-500 flex-grow"></div>
            </div>
            <p className="text-2xl font-bold text-white leading-relaxed italic drop-shadow-md">
              “{result.eventAnalysis.summary}”
            </p>
          </div>

          <div className="pt-8 border-t border-white/5 flex items-center justify-between gap-6">
            <div className="text-left space-y-1.5">
              <p className="text-[11px] text-slate-400 font-bold tracking-wider">天机面相 · AI 命理实验室</p>
              <p className="text-[10px] text-slate-600 leading-tight">长按保存此签<br/>扫码开启您的天机观测</p>
            </div>
            <div className="w-20 h-20 bg-white p-1.5 rounded-xl shrink-0 shadow-[0_0_20px_rgba(255,255,255,0.1)]">
              <img 
                src={qrCodePath} 
                alt="QR Code" 
                className="w-full h-full"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=' + encodeURIComponent(window.location.href);
                }}
              />
            </div>
          </div>
        </div>
        
        {/* Interaction Guidance */}
        <div className="bg-amber-500 py-4 text-center">
          <p className="text-xs text-black font-black tracking-[0.2em] uppercase">长按保存图片分享 · 趋吉避凶</p>
        </div>
      </div>
    </div>
  );
};
