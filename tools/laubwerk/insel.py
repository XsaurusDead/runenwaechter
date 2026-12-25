# Zusammenhangskomponenten: Ecken gleicher Lage gelten als verbunden. -> (Nummer je Dreieck, Zahl)
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
def inseln(P, I):
    _, inv = np.unique(P.round(4), axis=0, return_inverse=True); inv = inv.ravel(); J = inv[I]; n = inv.max() + 1; a = np.concatenate([J[:, 0], J[:, 1]]); b = np.concatenate([J[:, 1], J[:, 2]]); _, l = connected_components(coo_matrix((np.ones(len(a)), (a, b)), (n, n)), directed=False)
    _, l = np.unique(l[J[:, 0]], return_inverse=True); return l, l.max() + 1
