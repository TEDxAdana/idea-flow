import React, { useState, useRef } from 'react';
import { Mic, Square, Play, Trash2 } from 'lucide-react';

interface VoiceRecorderProps {
  onSave: (blob: Blob) => void;
}

export const VoiceRecorder: React.FC<VoiceRecorderProps> = ({ onSave }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        onSave(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Microphone access denied', err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const deleteRecording = () => {
    setAudioUrl(null);
    // In a real app we might want to notify parent that it's deleted
  };

  return (
    <div className="p-6 border-2 border-ted-gray-light bg-ted-gray-light/30 flex flex-col items-center space-y-4">
      {!audioUrl ? (
        <button
          onClick={isRecording ? stopRecording : startRecording}
          className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${
            isRecording ? 'bg-ted-black animate-pulse' : 'bg-ted-red hover:scale-105'
          } text-white`}
        >
          {isRecording ? <Square size={24} /> : <Mic size={24} />}
        </button>
      ) : (
        <div className="flex items-center space-x-4 w-full">
          <audio src={audioUrl} controls className="flex-1" />
          <button
            onClick={deleteRecording}
            className="p-2 text-ted-gray-dark hover:text-ted-red transition-colors"
          >
            <Trash2 size={20} />
          </button>
        </div>
      )}
      <p className="text-sm font-medium text-ted-gray-dark">
        {isRecording ? 'Kayıt yapılıyor...' : audioUrl ? 'Kayıt tamamlandı' : 'Sesinizi kaydedin'}
      </p>
    </div>
  );
};
