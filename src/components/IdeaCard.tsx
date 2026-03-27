import React from 'react';
import { motion } from 'motion/react';
import { IdeaCardData } from '../types';
import { Download } from 'lucide-react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface IdeaCardProps {
  data: IdeaCardData;
  onDownload?: () => void;
}

export const IdeaCard: React.FC<IdeaCardProps> = ({ data }) => {
  const cardRef = React.useRef<HTMLDivElement>(null);

  const handleDownload = async () => {
    if (!cardRef.current) return;
    const canvas = await html2canvas(cardRef.current, {
      scale: 2,
      backgroundColor: '#ffffff',
    });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const imgProps = pdf.getImageProperties(imgData);
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save('fikir-kartim.pdf');
  };

  return (
    <div className="space-y-8">
      <div 
        ref={cardRef}
        className="bg-white border-4 border-ted-black p-8 md:p-12 shadow-2xl max-w-2xl mx-auto relative overflow-hidden"
      >
        {/* TEDx Style Accent */}
        <div className="absolute top-0 left-0 w-2 h-full bg-ted-red" />
        
        <div className="space-y-10">
          <header className="border-b-2 border-ted-gray-light pb-6">
            <div className="flex justify-between items-start">
              <div className="space-y-4">
                <img 
                  src="https://upload.wikimedia.org/wikipedia/commons/thumb/a/aa/TEDx_logo.svg/2560px-TEDx_logo.svg.png" 
                  alt="TEDx Logo" 
                  className="h-6 w-auto"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <h2 className="text-4xl font-black tracking-tighter leading-none">
                    Fikir <span className="text-ted-red">kartı</span>
                  </h2>
                  <p className="text-sm font-bold text-ted-gray-dark mt-2 tracking-widest">
                    Workshop çıktısı
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs font-black tracking-widest text-ted-gray-dark">Katılımcı</p>
                <p className="text-lg font-bold tracking-tight">{data.userName}</p>
              </div>
            </div>
          </header>

          <section className="space-y-2">
            <h3 className="text-xs font-black tracking-widest text-ted-red">01. Tespit</h3>
            <p className="text-xl font-medium leading-relaxed italic">"{data.detection}"</p>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <h3 className="text-xs font-black tracking-widest text-ted-red">02. İç Karşılık</h3>
              <div className="space-y-4">
                {data.innerResponse.text && (
                  <p className="text-sm text-ted-gray-dark">{data.innerResponse.text}</p>
                )}
                {data.innerResponse.drawingDataUrl && (
                  <img 
                    src={data.innerResponse.drawingDataUrl} 
                    alt="Çizim" 
                    className="w-full h-auto object-contain max-h-[400px] border border-ted-gray-light"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>
            </div>
            <div className="space-y-2">
              <h3 className="text-xs font-black tracking-widest text-ted-red">03. Tersine Çevirme</h3>
              <div className="space-y-2">
                <p className="text-sm font-bold tracking-tight">{data.reversal.emotion}</p>
                <p className="text-lg font-bold leading-tight">{data.reversal.statement}</p>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-xs font-black tracking-widest text-ted-red">04. Sahne Kurma</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              <p className="text-sm leading-relaxed">{data.scene.description}</p>
              {data.scene.imageUrl && (
                <div className="bg-ted-gray-light border border-ted-gray-light">
                  <img 
                    src={data.scene.imageUrl} 
                    alt="Sahne" 
                    className="w-full h-auto object-contain max-h-[400px]"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}
            </div>
          </section>

          <section className="bg-ted-black text-white p-6 -mx-8 md:-mx-12 -mb-8 md:-mb-12">
            <h3 className="text-xs font-black tracking-widest text-ted-red mb-2">05. Fikir</h3>
            <p className="text-2xl font-bold tracking-tight leading-tight">{data.idea}</p>
          </section>
        </div>
      </div>

      <div className="flex justify-center">
        <button onClick={handleDownload} className="ted-button-primary flex items-center space-x-2">
          <Download size={20} />
          <span>Pdf indir</span>
        </button>
      </div>
    </div>
  );
};
