/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, ChevronLeft, Check, Info, Camera, Image as ImageIcon, Sparkles, PenLine, Mic, Clock } from 'lucide-react';
import { StageId, IdeaCardData } from './types';
import { DrawingCanvas } from './components/DrawingCanvas';
import { VoiceRecorder } from './components/VoiceRecorder';
import { IdeaCard } from './components/IdeaCard';
import confetti from 'canvas-confetti';

const STAGES: { id: StageId; label: string }[] = [
  { id: 0, label: 'İsim' },
  { id: 1, label: 'Tespit' },
  { id: 2, label: 'İç Karşılık' },
  { id: 3, label: 'Tersine Çevirme' },
  { id: 4, label: 'Dur ve Düşün' },
  { id: 5, label: 'Sahne Kurma' },
  { id: 6, label: 'Fikir' },
  { id: 7, label: 'Kart Oluşturma' },
  { id: 8, label: 'Tamamlama' },
];

const PRODUCTION_STAGE_CONFIG: Record<number, { duration: number; minStay: number }> = {
  1: { duration: 600, minStay: 420 }, // 10m, 7m
  2: { duration: 300, minStay: 300 }, // 5m, 5m
  3: { duration: 600, minStay: 420 }, // 10m, 7m
  4: { duration: 120, minStay: 120 }, // 2m, 2m
  5: { duration: 360, minStay: 360 }, // 6m, 6m
  6: { duration: 600, minStay: 600 }, // 10m, 10m
};

const TEST_STAGE_CONFIG: Record<number, { duration: number; minStay: number }> = {
  1: { duration: 60, minStay: 40 },
  2: { duration: 60, minStay: 60 },
  3: { duration: 60, minStay: 40 },
  4: { duration: 60, minStay: 60 },
  5: { duration: 60, minStay: 60 },
  6: { duration: 60, minStay: 60 },
};

const getStageConfig = () => {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'test') {
      return TEST_STAGE_CONFIG;
    }
  }
  return PRODUCTION_STAGE_CONFIG;
};

const STAGE_CONFIG = getStageConfig();

const Timer = ({ timeLeft, total }: { timeLeft: number; total: number }) => {
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const progress = (timeLeft / total) * 100;

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center space-y-1 opacity-30 hover:opacity-100 transition-opacity duration-500">
      <div className="text-[9px] font-black tracking-widest text-ted-gray-dark flex items-center space-x-1.5">
        <Clock size={8} />
        <span>{mins}:{secs.toString().padStart(2, '0')}</span>
      </div>
      <div className="w-12 h-[1px] bg-ted-gray-light rounded-full overflow-hidden">
        <motion.div 
          className="h-full bg-ted-gray-dark"
          initial={{ width: '100%' }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 1, ease: 'linear' }}
        />
      </div>
    </div>
  );
};

const getAIFeedback = (stage: StageId, data: IdeaCardData): string | null => {
  const lowercaseInput = (text: string) => text.toLowerCase().trim();

  const isAbstract = (text: string) => {
    const abstractKeywords = ['kimse', 'adalet', 'herkes', 'insanlar', 'sahte', 'mutlu değil', 'yok', 'hiçbir', 'hep', 'asla', 'her zaman', 'her yer'];
    return abstractKeywords.some(k => text.toLowerCase().includes(k)) || text.length < 15;
  };

  const isObservation = (text: string) => {
    const observationKeywords = ['bakıyor', 'dinlemiyor', 'görüyorum', 'yapıyorlar', 'izliyorum', 'fark ettim', 'gözlemledim'];
    return observationKeywords.some(k => text.toLowerCase().includes(k));
  };

  const isPersonal = (text: string) => {
    const personalKeywords = ['ben', 'kendimi', 'sürekli', 'yapıyorum', 'hissediyorum', 'ertele', 'korkuyorum', 'benim'];
    return personalKeywords.some(k => text.toLowerCase().includes(k));
  };

  const currentInput = stage === 1 ? data.detection :
                       stage === 2 ? data.innerResponse.text :
                       stage === 3 ? data.reversal.statement :
                       stage === 4 ? data.reversal.statement :
                       stage === 5 ? data.scene.description :
                       stage === 6 ? data.idea : '';

  if (!currentInput || currentInput.trim().length === 0) return null;

  const text = lowercaseInput(currentInput);

  // Edge cases
  if (text.length > 0 && text.length < 5) {
    return "Bu atölyede tek bir doğru cevap yok. Aklına gelen en küçük şeyle başlayabilirsin.";
  }

  if (text.length > 400) {
    return "Bunu biraz daha sade bir cümleye indirebilir misin?";
  }

  switch (stage) {
    case 1:
      if (isPersonal(text)) return "Bu oldukça net bir başlangıç. İstersen biraz daha somutlaştırabilirsin.";
      if (isObservation(text)) return "Bu bir gözlem gibi görünüyor. Bunu bir ana bağlarsan daha güçlü olabilir.";
      if (isAbstract(text)) return "Bu cümle oldukça genel görünüyor. İstersen bunu bir ana indirebilirsin. Bunu en son ne zaman böyle hissettin?";
      return null;

    case 2:
      if (text.length < 10) return "Biraz daha netleştirmek ister misin? Sıkışmışlık, yalnızlık, öfke, belirsizlik.";
      return null;

    case 3:
      // Heuristic for reversal check
      const original = lowercaseInput(data.detection);
      const isTooSimilar = text.split(' ').some(word => word.length > 3 && original.includes(word)) && text.length < original.length + 10;
      
      if (isAbstract(text)) return "Bu cümle biraz genel görünüyor. Daha görünür bir hale getirmek ister misin?";
      if (isTooSimilar) return "Bu hâlâ mevcut duruma yakın görünüyor. Biraz daha tersine çevirmeyi deneyebilirsin.";
      if (text.length > 20) return "Bu gerçekten durumu tersine çeviren bir cümle.";
      return "Bu doğru yönde ama biraz daha net olabilir.";

    case 4:
      if (isAbstract(text)) return "Bu hâlâ biraz genel görünüyor. Bunu bir ana indirirsen daha güçlü olabilir.";
      return "Bu oldukça net bir durum. Buradan güçlü bir fikir çıkabilir.";

    case 5:
      if (text.length < 25) return "Bunu tek bir an olarak hayal edebilir misin? Orada kim var? Ne oluyor?";
      return "Bu cümlede bir sahne oluşmaya başladı.";

    case 6:
      if (text.length < 20 || text.includes('olmalı')) return "Bu daha çok bir başlık gibi görünüyor. Bunu biraz netleştirebiliriz. Bu nerede olur? Kim için olur? Nasıl çalışır?";
      return "Bu oldukça somut bir fikir.";

    default:
      return null;
  }
};

const AICompanion = ({ feedback }: { feedback: string | null }) => {
  if (!feedback) return null;
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      className="bg-ted-red/5 border-l-2 border-ted-red p-4 mt-6 space-y-2"
    >
      <div className="flex items-center space-x-2 text-ted-red">
        <Sparkles size={14} />
        <span className="text-[10px] font-black tracking-widest">Düşünce eşlikçisi</span>
      </div>
      <p className="text-xs text-ted-gray-dark leading-relaxed whitespace-pre-line">
        {feedback}
      </p>
    </motion.div>
  );
};

const MemoryBlock = ({ items }: { items: { label: string; content: React.ReactNode; secondary?: boolean }[] }) => (
  <div className="space-y-4 bg-ted-gray-light p-6 border border-ted-gray-medium/10 w-full mb-8 text-left">
    {items.map((item, index) => (
      <div key={index} className={item.secondary ? "opacity-60 space-y-1" : "space-y-1"}>
        <p className={item.secondary ? "text-[8px] font-bold tracking-widest text-ted-gray-dark" : "text-[10px] font-black tracking-widest text-ted-red"}>
          {item.label}
        </p>
        <div className={item.secondary ? "text-xs text-ted-gray-dark italic leading-relaxed" : "text-sm text-ted-gray-dark italic leading-relaxed"}>
          {item.content}
        </div>
      </div>
    ))}
  </div>
);

export default function App() {
  const [currentStage, setCurrentStage] = useState<StageId>(0);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [hasStayedEnough, setHasStayedEnough] = useState<boolean>(false);
  const [isTimeUp, setIsTimeUp] = useState<boolean>(false);
  const [data, setData] = useState<IdeaCardData>({
    userName: '',
    detection: '',
    innerResponse: {
      text: '',
    },
    reversal: {
      emotion: '',
      statement: '',
    },
    scene: {
      description: '',
    },
    idea: '',
  });

  const [reversalCheck, setReversalCheck] = useState<boolean | null>(null);
  const [showWarning, setShowWarning] = useState(false);

  const nextStage = () => {
    if (currentStage === 2) {
      const hasInput = data.innerResponse.text.trim() || data.innerResponse.audioBlob || data.innerResponse.drawingDataUrl;
      if (!hasInput) {
        setShowWarning(true);
        return;
      }
    }
    setShowWarning(false);

    if (currentStage < 8) {
      setCurrentStage((prev) => (prev + 1) as StageId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const prevStage = () => {
    if (currentStage > 0) {
      setCurrentStage((prev) => (prev - 1) as StageId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setData(prev => ({
          ...prev,
          scene: { ...prev.scene, imageUrl: reader.result as string }
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  useEffect(() => {
    if (currentStage === 7) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#eb0028', '#000000', '#ffffff']
      });
    }
  }, [currentStage]);

  useEffect(() => {
    const config = STAGE_CONFIG[currentStage];
    if (!config) {
      setTimeLeft(0);
      setHasStayedEnough(true);
      setIsTimeUp(false);
      return;
    }

    setTimeLeft(config.duration);
    setHasStayedEnough(false);
    setIsTimeUp(false);

    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      const remaining = Math.max(0, config.duration - elapsed);
      setTimeLeft(remaining);

      if (elapsed >= config.minStay) {
        setHasStayedEnough(true);
      }

      if (remaining === 0) {
        clearInterval(interval);
        setIsTimeUp(true);
        // Soft bell sound
        const bell = new Audio('https://assets.mixkit.co/active_storage/sfx/1073/1073-preview.mp3');
        bell.volume = 0.3;
        bell.play().catch(() => {});
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [currentStage]);

  const renderStage = () => {
    switch (currentStage) {
      case 0:
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div className="space-y-2">
              <p className="text-[10px] font-black tracking-widest text-ted-red">İsim</p>
              <h2 className="text-3xl md:text-5xl font-black tracking-tighter leading-none">
                Adınız
              </h2>
              <p className="text-ted-gray-dark text-sm font-medium">
                Bu isim fikir kartında yer alacak 👀
              </p>
            </div>
            <input
              className="ted-input"
              placeholder="Adınızı buraya yazın..."
              value={data.userName}
              onChange={(e) => setData({ ...data, userName: e.target.value })}
            />
          </motion.div>
        );

      case 1:
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div className="space-y-6">
              <div className="space-y-4">
                <p className="text-[10px] font-black tracking-widest text-ted-red">Tespit</p>
                <h2 className="text-3xl md:text-5xl font-black tracking-tighter leading-none">
                  Hayatınızdaki garip, anlam veremediğiniz veya <span className="text-ted-red">"Bu niye böyle?"</span> diye düşündüğünüz bir durum
                </h2>
                <div className="flex items-start space-x-3 text-ted-gray-dark bg-ted-gray-light p-4 border-l-4 border-ted-red">
                  <Info className="shrink-0 mt-1" size={18} />
                  <div className="space-y-2">
                    <p className="text-sm font-medium">
                      Lütfen bu durumu en son ne zaman böyle düşündüğünüzü hissettiğiniz bir ana indirgeyiniz.
                    </p>
                    <div className="pt-2 space-y-1">
                      <p className="text-[10px] font-black tracking-widest text-ted-red">Örnekler:</p>
                      <ul className="text-xs space-y-1 italic opacity-80">
                        <li>• İnsanlar konuşurken birbirini dinlemiyor</li>
                        <li>• Kalabalıkta bile yalnız hissediliyor</li>
                        <li>• İnsanlar hayal kuruyor ama harekete geçmiyor</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
              <textarea
                className="ted-textarea"
                placeholder="Buraya yazın..."
                value={data.detection}
                onChange={(e) => setData({ ...data, detection: e.target.value })}
              />
            </div>
            <AICompanion feedback={getAIFeedback(currentStage, data)} />
          </motion.div>
        );

      case 2:
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-12"
          >
            <MemoryBlock items={[
              { label: "Yazdığın durum", content: `"${data.detection}"` }
            ]} />

            <div className="space-y-4">
              <p className="text-[10px] font-black tracking-widest text-ted-red">İç Karşılık</p>
              <h2 className="text-3xl md:text-5xl font-black tracking-tighter leading-none">
                Bu durum sende <span className="text-ted-red">ne bırakıyor?</span>
              </h2>
            </div>
            
            <div className="grid grid-cols-1 gap-12">
              <section className="space-y-4">
                <h3 className="text-xs font-black tracking-widest text-ted-gray-dark">Yazıyla ifade et</h3>
                <input
                  className="ted-input"
                  placeholder="Birkaç kelime veya cümle..."
                  value={data.innerResponse.text}
                  onChange={(e) => setData({ 
                    ...data, 
                    innerResponse: { ...data.innerResponse, text: e.target.value } 
                  })}
                />
              </section>

              <section className="space-y-4">
                <h3 className="text-xs font-black tracking-widest text-ted-gray-dark">Çizerek ifade et</h3>
                <DrawingCanvas 
                  initialData={data.innerResponse.drawingDataUrl}
                  onSave={(url) => setData({
                    ...data,
                    innerResponse: { ...data.innerResponse, drawingDataUrl: url }
                  })} 
                />
              </section>

              <section className="space-y-4">
                <h3 className="text-xs font-black tracking-widest text-ted-gray-dark">Sesle ifade et</h3>
                <VoiceRecorder onSave={(blob) => setData({
                  ...data,
                  innerResponse: { ...data.innerResponse, audioBlob: blob }
                })} />
              </section>
            </div>

            <AICompanion feedback={getAIFeedback(currentStage, data)} />

            {showWarning && (
              <p className="text-ted-red font-bold text-center animate-bounce">
                Lütfen bu durumun sizde ne bıraktığını ifade edin.
              </p>
            )}
          </motion.div>
        );

      case 3:
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-12"
          >
            <MemoryBlock items={[
              { label: "Yazdığın durum", content: `"${data.detection}"` },
              { 
                label: "Bu durum sende ne bırakmıştı", 
                content: (
                  <div className="flex items-center space-x-3">
                    {data.innerResponse.text && <span>"{data.innerResponse.text}"</span>}
                    <div className="flex space-x-2">
                      {data.innerResponse.drawingDataUrl && <PenLine size={14} className="text-ted-red" />}
                      {data.innerResponse.audioBlob && <Mic size={14} className="text-ted-red" />}
                    </div>
                  </div>
                )
              }
            ]} />

            <div className="space-y-4">
              <p className="text-[10px] font-black tracking-widest text-ted-red">Tersine Çevirme</p>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-ted-red">Durumu tersine çevir</h3>
                <h2 className="text-3xl md:text-5xl font-black tracking-tighter leading-none">
                  Yeni bir <span className="text-ted-red">perspektif</span> inşa et.
                </h2>
              </div>
            </div>

            <div className="space-y-10">
              <div className="space-y-4">
                <label className="text-sm font-bold tracking-widest">Mevcut durumun sizde yarattığı en yoğun duygu</label>
                <input
                  className="ted-input"
                  placeholder="Örn: Çaresizlik, merak..."
                  value={data.reversal.emotion}
                  onChange={(e) => setData({
                    ...data,
                    reversal: { ...data.reversal, emotion: e.target.value }
                  })}
                />
              </div>

              <div className="space-y-4" id="reversal-sentence">
                <label className="text-sm font-bold tracking-widest">Durumu tersine çevirme cümleniz</label>
                <textarea
                  className="ted-textarea min-h-[100px]"
                  placeholder="Bu durumu nasıl başka türlü görebiliriz?"
                  value={data.reversal.statement}
                  onChange={(e) => setData({
                    ...data,
                    reversal: { ...data.reversal, statement: e.target.value }
                  })}
                />
              </div>

              <div className="space-y-6 pt-6 border-t-2 border-ted-gray-light">
                <p className="text-xl font-bold">Yazdığın bu yeni durum cümlesi, az önce yazdığın durumu gerçekten değiştiriyor mu?</p>
                <div className="flex space-x-4">
                  <button 
                    onClick={() => setReversalCheck(true)}
                    className={`flex-1 py-4 border-2 font-black tracking-widest transition-all ${
                      reversalCheck === true ? 'bg-ted-black text-white border-ted-black' : 'border-ted-gray-medium hover:border-ted-black'
                    }`}
                  >
                    Evet
                  </button>
                  <button 
                    onClick={() => {
                      setReversalCheck(false);
                      document.getElementById('reversal-sentence')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className={`flex-1 py-4 border-2 font-black tracking-widest transition-all ${
                      reversalCheck === false ? 'bg-ted-red text-white border-ted-red' : 'border-ted-gray-medium hover:border-ted-red'
                    }`}
                  >
                    Hayır
                  </button>
                </div>
                {reversalCheck === false && (
                  <p className="text-ted-red font-bold text-sm animate-pulse">
                    Lütfen cümleyi daha derinlemesine düşünerek tekrar yazmayı deneyin.
                  </p>
                )}
                <AICompanion feedback={getAIFeedback(currentStage, data)} />
              </div>
            </div>
          </motion.div>
        );

      case 4:
        return (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center text-center space-y-8 py-12"
          >
            <div className="w-24 h-1 bg-ted-red" />
            <div className="space-y-4">
              <p className="text-[10px] font-black tracking-widest text-ted-red">Dur ve Düşün</p>
              <h2 className="text-4xl md:text-6xl font-black tracking-tighter leading-tight">
                Bir an için <br /> <span className="text-ted-red">durun ve düşünün.</span>
              </h2>
            </div>
            <p className="text-xl text-ted-gray-dark max-w-md leading-relaxed">
              Az önce yazdığınız tersine çevirme cümlesi zihninizde nasıl bir görüntü oluşturuyor?
            </p>
            
            <div className="max-w-lg w-full">
              <MemoryBlock items={[
                { label: "Tersine çevirdiğin durum", content: `"${data.reversal.statement}"` },
                { label: "Mevcut durum", content: `"${data.detection}"`, secondary: true }
              ]} />
            </div>

            <AICompanion feedback={getAIFeedback(currentStage, data)} />

            <div className="w-24 h-1 bg-ted-red" />
          </motion.div>
        );

      case 5:
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-12"
          >
            <MemoryBlock items={[
              { label: "Tersine çevirme cümlen", content: `"${data.reversal.statement}"` }
            ]} />

            <div className="space-y-4">
              <p className="text-[10px] font-black tracking-widest text-ted-red">Sahne Kurma</p>
              <div className="space-y-4">
                <h2 className="text-3xl md:text-5xl font-black tracking-tighter leading-none">
                  Bu yeni durum gerçek olsaydı <span className="text-ted-red">nasıl bir an</span> olurdu?
                </h2>
                <p className="text-ted-gray-dark font-medium italic">"Bir kare fotoğraf gibi düşünün."</p>
              </div>
            </div>

            <div className="space-y-10">
              <div className="space-y-4">
                <label className="text-sm font-bold tracking-widest">Sahne açıklaması</label>
                <textarea
                  className="ted-textarea"
                  placeholder="Işık, insanlar, çevre, hisler..."
                  value={data.scene.description}
                  onChange={(e) => setData({
                    ...data,
                    scene: { ...data.scene, description: e.target.value }
                  })}
                />
              </div>

              <div className="space-y-4">
                <label className="text-sm font-bold tracking-widest">Bu yeni durumun temsili görüntüsü</label>
                <div className="relative group">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    id="image-upload"
                  />
                  <label 
                    htmlFor="image-upload"
                    className="flex flex-col items-center justify-center w-full min-h-[256px] border-4 border-dashed border-ted-gray-light hover:border-ted-red transition-colors cursor-pointer bg-ted-gray-light/20 p-4"
                  >
                    {data.scene.imageUrl ? (
                      <img 
                        src={data.scene.imageUrl} 
                        alt="Yüklenen" 
                        className="w-full h-auto object-contain max-h-[400px]"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="flex flex-col items-center space-y-2 text-ted-gray-dark group-hover:text-ted-red">
                        <ImageIcon size={48} />
                        <span className="font-bold tracking-widest text-xs">Görsel yükle</span>
                      </div>
                    )}
                  </label>
                </div>
              </div>
            </div>
            <AICompanion feedback={getAIFeedback(currentStage, data)} />
          </motion.div>
        );

      case 6:
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <MemoryBlock items={[
              { label: "Tersine çevirme cümlen", content: `"${data.reversal.statement}"` },
              { label: "Sahne açıklaman", content: `"${data.scene.description}"` }
            ]} />

            <div className="space-y-4">
              <p className="text-[10px] font-black tracking-widest text-ted-red">Fikir</p>
              <h2 className="text-3xl md:text-5xl font-black tracking-tighter leading-none">
                Bu durumun gerçekten oluşması için <span className="text-ted-red">ne yapılabilir?</span>
              </h2>
            </div>
            <div className="space-y-4">
              <label className="text-sm font-bold tracking-widest">Aklına gelen fikri yaz</label>
              <textarea
                className="ted-textarea"
                placeholder="Somut bir adım veya bir fikir..."
                value={data.idea}
                onChange={(e) => setData({ ...data, idea: e.target.value })}
              />
              <p className="text-xs text-ted-gray-dark italic">Küçük bir değişiklik bile yeterli</p>
            </div>
            <AICompanion feedback={getAIFeedback(currentStage, data)} />
          </motion.div>
        );

      case 7:
        return (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-12"
          >
            <div className="text-center space-y-4">
              <h2 className="text-4xl md:text-6xl font-black tracking-tighter">Tebrikler.</h2>
              <p className="text-xl text-ted-gray-dark">Düşünce yolculuğunuzun sonuna geldiniz.</p>
              <div className="pt-4">
                <p className="text-sm text-ted-gray-dark italic">Bu fikir küçük olabilir.</p>
                <p className="text-sm text-ted-gray-dark italic">Ama gerçek olması yeterli.</p>
              </div>
            </div>
            <IdeaCard data={data} />
          </motion.div>
        );

      case 8:
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-12"
          >
            <div className="space-y-4">
              <h2 className="text-3xl md:text-5xl font-black tracking-tighter leading-none">
                Yolculuk <span className="text-ted-red">tamamlandı</span>
              </h2>
              <p className="text-xl text-ted-gray-dark">Kendi fikrinizle baş başasınız.</p>
            </div>

            <div className="p-12 border-2 border-ted-gray-light bg-ted-gray-light/10 text-center space-y-6">
              <p className="text-lg text-ted-gray-dark leading-relaxed italic">
                "Fikirler paylaşıldıkça değil, üzerinde düşünüldükçe olgunlaşır."
              </p>
              <div className="w-12 h-1 bg-ted-red mx-auto" />
            </div>

            <div className="pt-12 border-t-2 border-ted-gray-light text-center">
              <button 
                onClick={() => window.location.reload()}
                className="ted-button-secondary"
              >
                Yeni bir yolculuğa başla
              </button>
            </div>
          </motion.div>
        );

      default:
        return null;
    }
  };

  const isNextDisabled = () => {
    if (!hasStayedEnough) return true;
    if (currentStage === 0) return !data.userName.trim();
    if (currentStage === 1) return !data.detection.trim();
    if (currentStage === 3) return !data.reversal.emotion.trim() || !data.reversal.statement.trim() || reversalCheck !== true;
    if (currentStage === 5) return !data.scene.description.trim();
    if (currentStage === 6) return !data.idea.trim();
    return false;
  };

  return (
    <div className="min-h-screen bg-ted-white selection:bg-ted-red selection:text-white">
      {/* Header / Nav */}
      <header className="fixed top-0 left-0 w-full bg-white/80 backdrop-blur-md z-50 border-b border-ted-gray-light">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center">
            <img 
              src="https://upload.wikimedia.org/wikipedia/commons/thumb/a/aa/TEDx_logo.svg/2560px-TEDx_logo.svg.png" 
              alt="tedx logo" 
              className="h-6 md:h-8 w-auto object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="hidden md:flex items-center space-x-1">
            {STAGES.map((s) => (
              <div 
                key={s.id}
                className={`h-1 w-8 transition-all ${
                  currentStage >= s.id ? 'bg-ted-red' : 'bg-ted-gray-light'
                }`}
              />
            ))}
          </div>
          <div className="text-xs font-black tracking-widest text-ted-gray-dark">
            Aşama {currentStage} / 8
          </div>
        </div>
      </header>

      {STAGE_CONFIG[currentStage] && (
        <Timer timeLeft={timeLeft} total={STAGE_CONFIG[currentStage].duration} />
      )}

      {/* Main Content */}
      <main className="thinking-container pt-32 pb-32">
        <AnimatePresence mode="wait">
          <div key={currentStage}>
            {renderStage()}
          </div>
        </AnimatePresence>
      </main>

      {/* Footer Controls */}
      <footer className="fixed bottom-0 left-0 w-full bg-white border-t border-ted-gray-light p-6 z-50">
        <div className="max-w-2xl mx-auto flex justify-between items-center">
          <button
            onClick={prevStage}
            disabled={currentStage === 1 || currentStage === 8}
            className="flex items-center space-x-2 font-black tracking-widest text-xs disabled:opacity-0 transition-all hover:text-ted-red"
          >
            <ChevronLeft size={16} />
            <span>Geri</span>
          </button>

          <div className="flex-1 flex justify-center px-8">
            <div className="md:hidden text-[10px] font-black tracking-widest text-ted-gray-dark">
              {STAGES.find(s => s.id === currentStage)?.label}
            </div>
          </div>

          <button
            onClick={nextStage}
            disabled={isNextDisabled() || currentStage === 8}
            className={`flex items-center space-x-2 font-black tracking-widest text-xs transition-all ${
              isNextDisabled() ? 'text-ted-gray-medium cursor-not-allowed' : 'text-ted-red hover:translate-x-1'
            }`}
          >
            <span>
              {(!hasStayedEnough && STAGE_CONFIG[currentStage]) ? 
               'Düşünmeye devam et...' : 
               (currentStage === 6 ? 'Kartı oluştur' : 'Devam et')}
            </span>
            <ChevronRight size={16} />
          </button>
        </div>
      </footer>
    </div>
  );
}
