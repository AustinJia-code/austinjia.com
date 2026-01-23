# Milk Yield Regression</br>
Final project for CS363M Principles of Machine Learning, placing 1st of 52. </br>

***Kaggle**: <a href="https://www.kaggle.com/competitions/fall-2025-ml-course-project/leaderboard" target="_blank">https://www.kaggle.com/.../fall-2025-ml-course-project/leaderboard</a>*\
***Repository**: <a href="https://github.com/AustinJia-code/Yield-Regression" target="_blank">https://github.com/AustinJia-code/Yield-Regression</a>*
<hr>

### About
All teams were given tabular data (~200k rows) with various data on cows and their
milk yields. The goal was to predict the milk yield of a separate dataset and
minimize the RMSE.

Meet our trusty mascot Gordobob (named after Gordobob), who we used as a seed throughout the code:
```python
SEED = int ("".join (str (ord (c)) for c in
            """  __________________
               < GORDOBOB GOT MILK! >
                 ------------------
                         \   ^__^
                          \  (oo)\________
                             (__)\        )\
                                 ||----w-||
                                 ||    ; ||
                      so much milk -> """       )) % (2 ** 32)
```

### Feature Engineering
We were limited to modelling techniques taught in class, so the most important 
effort that set our group apart was feature engineering. We evaluated all features
on correlation with the label, checked for irregularities (noise, outliers, etc.),
and modified them as necessary.

For example, one strong signal we found was in date. Raw date is exceedingly unuseful
as there are far too many unique values for a neural net to extract meaningful data.
However, when year is removed and the yields are plotted by season, an obvious
pattern emerges:
    
<center><img src="/images/MLK/GORDOBOB_7_0.png" width="600" style="height: auto;"></center>
    
To take advantage of this, we converted all dates to season and one-hot encoded them.

Another interesting feature was age:

<center><img src="/images/MLK/GORDOBOB_9_0.png" width="600" style="height: auto;"></center>
    
Unfortunately, dairy cows often die around five years old, and those who make it
are weak :(. There is clearly a strong signal here, but it is non-linear. While
a neural-net should theoretically be able to learn it, we found helping it along
to be beneficial.

To do this, we adjusted the slope of the <60 month old cows to match that of >60
month old cows, and added an additional "Young" binary feature to encourage the
NN to easily account for the discontinuity:

```python
data['Age_Months'] = np.where (data['Age_Months'] < 60,
                               75 - data['Age_Months'],
                               data['Age_Months'])

data['Young'] = (data['Age_Months'] < 60).astype (int)
```

An important thing we noticed is that less is best with neural nets. Giving an
NN too much data destroys its learning, and we ended up entirely dropping over
half of the columns initially given.

Groups that used models such as CatBoost (tree/entropy based splitters) did not 
need to worry about things like this, so it would be interesting to see what
patterns could be extracted by ensembling further with varied model types. We did
not have time to try that out.

### Modeling Approach
Brief Summary:
* Tried Random Forest to moderate success, then switched to Neural Net (NN)
* A NN is trained on each of five folds, then a final NN is trained on all the data with the largest max iteration count amongst the five folds
* A Ridge Regressor is fit to predict residuals from the average predictions of the six models
    * Given more time, we would have experimented with an NN stacker using the six predictions as meta-parameters
* Hyperparameters, models used, and general preprocessing were tested beforehand using a properly separated validation set

If you are interested in seeing more of the process of how we reached the final model,
see [/GORDOBOB.ipynb](https://github.com/AustinJia-code/Yield-Regression/blob/main/GORDOBOB.ipynb).

The first neural net we tried was trained on all of the data, with a max iteration
found from a test set with 20% of the data held out. However, we were pretty
uncomfortable with that methodology. To avoid the possibilities of overfitting
to that original 80% test set and underfitting to the full data, we ensembled five folds
in addition to the one large model. We then stacked these six models with a 
ridge regressor to iron out any final biases we could.

Here are some results with various combinations:

```python
============================================================
RESIDUAL STACKING - COMPARISON
============================================================

APPROACH 1: Residual model trained on 5 K-Fold models only
------------------------------------------------------------
5-Fold Model weights:
  Fold 1: Val RMSE=4.12940
  Fold 2: Val RMSE=4.12844
  Fold 3: Val RMSE=4.12985
  Fold 4: Val RMSE=4.12714
  Fold 5: Val RMSE=4.12678

Training residuals (5-fold) - Mean: 0.05266, Std: 4.09701
Validation residual predictions (5-fold) - Mean: 0.05269, Std: 0.02266

Testing dampening factors (5-fold):
  Dampening 0.3: RMSE = 4.12658
  Dampening 0.5: RMSE = 4.12650
  Dampening 0.7: RMSE = 4.12645
  Dampening 1.0: RMSE = 4.12644

Best dampening factor (5-fold): 1.0

============================================================
APPROACH 2: Residual model trained on all 6 models (5 folds + full)
------------------------------------------------------------
All 6 model weights:
  Fold 1: Val RMSE=4.12940
  Fold 2: Val RMSE=4.12844
  Fold 3: Val RMSE=4.12985
  Fold 4: Val RMSE=4.12714
  Fold 5: Val RMSE=4.12678
  Full 6: Val RMSE=4.12890

Training residuals (6 models) - Mean: 0.06562, Std: 4.09676
Validation residual predictions (6 models) - Mean: 0.06566, Std: 0.02095

Testing dampening factors (6 models):
  Dampening 0.3: RMSE = 4.12663
  Dampening 0.5: RMSE = 4.12650
  Dampening 0.7: RMSE = 4.12642
  Dampening 1.0: RMSE = 4.12639

Best dampening factor (6 models): 1.0

============================================================
RESIDUAL STACKING COMPARISON
============================================================
5-Fold Weighted Ensemble:              4.12676
5-Fold + Residual Stacking:            4.12644
6-Model Weighted Ensemble:             4.12691
6-Model + Residual Stacking:           4.12639

============================================================
IMPROVEMENTS FROM RESIDUAL STACKING
============================================================
5-Fold approach improvement:           0.00032
6-Model approach improvement:          0.00052
```

The most important output is the second to last section, which shows that the 
6-model residual stacker was the best performer. The gains may not seem like
a lot, but the leaderboards were decided by margins as small as .0002!

```bash
                  __________________
                < THANKS FOR READING! >
                  ------------------
                           \   ^__^
                            \  (oo)\________
                               (__)\        )\
                                   ||----w-||
                                   ||      ||
```