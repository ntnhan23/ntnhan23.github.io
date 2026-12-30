import DotProduct from './DotProduct';
import Conv from './Conv';
import Eigen from './Eigen';
import Fusion from './Fusion';
import Perceptron from './Perceptron';
import { JobGreedy, JobLayers, JobSplit } from './Jobs';
import JobDeque from './JobDeque';
import { StrCompare, StrList, StrPoint, StrRange, StrRank } from './Strings';

// Figures a reader can drag, used in a post as ![caption](figures/NAME.fig).
export const FIGS = { 'dot-product': DotProduct, eigen: Eigen, fusion: Fusion, perceptron: Perceptron, conv: Conv,
  'cong-viec-chia-ngay': JobSplit, 'cong-viec-tham-lam': JobGreedy, 'cong-viec-hau-to': JobLayers, 'cong-viec-deque': JobDeque,
  'xau-vi-du': StrList, 'xau-so-sanh': StrCompare, 'xau-sua-mot-ky-tu': StrPoint, 'xau-gan-doan': StrRange, 'xau-xep-hang': StrRank };
