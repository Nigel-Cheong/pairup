export type Trainee = {
  id: string;
  name: string;
  email: string;
  group: 'Group A' | 'Group B';
  isPaired: boolean;
};

export type TraineeData = Omit<Trainee, 'id'>;

export type Pair = {
  id: string;
  traineeA: {
    id: string;
    name: string;
    email: string;
  };
  traineeB: {
    id: string;
    name: string;
    email: string;
  };
};

export type PairData = Omit<Pair, 'id'>;
