export type StageId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface IdeaCardData {
  userName: string;
  detection: string;
  innerResponse: {
    text: string;
    audioBlob?: Blob;
    drawingDataUrl?: string;
  };
  reversal: {
    emotion: string;
    statement: string;
  };
  scene: {
    description: string;
    imageUrl?: string;
  };
  idea: string;
}

export interface WorkshopState {
  currentStage: StageId;
  data: IdeaCardData;
}
