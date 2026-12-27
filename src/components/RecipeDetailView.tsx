import React, {ReactNode, useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Linking, StyleProp, StyleSheet, View, ViewStyle} from 'react-native';
import {Chip, Divider, List, Text} from 'react-native-paper';
import {Recipe} from '../api/types/recipes';
import {dietLabel} from '../helper/recipeDiet';
import {formatNutrient} from '../helper/nutrition';
import {formatDuration} from '../helper/recipeDuration';
import {useCheckedIngredients} from '../helper/useCheckedIngredients';
import {WindowSize, useWindowSize} from '../helper/useWindowSize';
import CentralStyles, {stickyOnWeb, useAppTheme} from '../styles/CentralStyles';
import {IngredientList} from './IngredientList';
import {NutritionSheetProps} from './NutritionSheet';
import {RecipeImageViewPager} from './RecipeImageViewPager';
import {SectionTitle} from './SectionTitle';
import {TextBullet} from './TextBullet';
import {AppScrollView} from './AppScrollView';
import {shownLanguage} from '../i18n/languages';

const getDomain = (url: string) => {
  return url.replace('http://', '').replace('https://', '').split(/[/?#]/)[0];
};

interface Props {
  recipe: Recipe;
  /** Servings the amounts are currently shown for. */
  scaledServings: number;
  onScaledServingsChange: (servings: number) => void;
  /** Shown above the ingredients. */
  note?: ReactNode;
  /**
   * Anything the surrounding screen offers to do with the recipe, shown below the steps.
   * What that is depends on whether this is your recipe or somebody else's.
   */
  footer?: ReactNode;
  nutrition?: {
    /** Whether the lines may be corrected, which only a recipe of your own may. */
    canCorrect: boolean;
    renderSheet: (sheetProps: NutritionSheetProps) => ReactNode;
  };
}

/**
 * A recipe as it is read: pictures, what it is at a glance, what goes in, and what to do.
 *
 * Shown both for a recipe of your own and for one somebody shared with you. Those two screens
 * differ in how the recipe is fetched, how its images are reached and what can be done with it -
 * not in what a recipe looks like, which is why none of that is decided here.
 *
 * @param {Props} props the recipe, how it is scaled, and what the screen offers to do with it
 * @return {JSX.Element} the recipe, ready to read
 */
export const RecipeDetailView = (props: Props) => {
  const {t, i18n} = useTranslation('translation');
  const theme = useAppTheme();
  const windowSize = useWindowSize();
  const wide = windowSize === 'wide';
  const ingredientChecklist = useCheckedIngredients();
  const [nutritionOpen, setNutritionOpen] = useState(false);

  // A different recipe starts with nothing ticked off. Keyed on the title rather than on the
  // recipe object, which changes identity on every refetch of the same recipe.
  useEffect(() => {
    ingredientChecklist.reset();
  }, [props.recipe.id, props.recipe.title]);

  // What a recipe is, at a glance: how long it takes, how much it makes, where it came from.
  const renderFacts = () => {
    const totalTime = formatDuration(props.recipe.totalTime);
    const prepTime = formatDuration(props.recipe.preparationTime);
    const diet = dietLabel(t, props.recipe.recipeType);

    return (
      <View style={styles.facts}>
        {props.recipe.ownerDisplayName &&
          <Chip icon="account" compact>
            {t('screens.households.ownedBy', {name: props.recipe.ownerDisplayName})}
          </Chip>
        }
        {totalTime &&
          <Chip icon="clock-outline" compact>{t('screens.recipe.totalTime', {duration: totalTime})}</Chip>
        }
        {prepTime &&
          <Chip icon="knife" compact>{t('screens.recipe.prepTime', {duration: prepTime})}</Chip>
        }
        {props.recipe.servings > 0 &&
          <Chip icon="silverware-fork-knife" compact>
            {t('screens.recipe.servingsCount', {count: props.recipe.servings})}
          </Chip>
        }
        {diet && <Chip icon="leaf" compact>{diet}</Chip>}
        {props.recipe.recipeSource &&
          <Chip
            icon="link-variant"
            compact
            onPress={() => Linking.openURL(props.recipe.recipeSource!)}>
            {getDomain(props.recipe.recipeSource)}
          </Chip>
        }
      </View>
    );
  };

  const renderNutritionRow = () => {
    const summary = props.recipe.nutrition;
    if (!summary || !props.nutrition) {
      return null;
    }
    const {canCorrect} = props.nutrition;
    const energy = formatNutrient(summary.values.energyKcal, 'kcal', shownLanguage(i18n));
    const value = t(summary.basis === 'SERVING' ? 'nutrition.summaryPerServing' : 'nutrition.summaryTotal', {energy});
    const description = {
      COMPLETE: value,
      INCOMPLETE: t('nutrition.summaryWithMissing', {value}),
      UNAVAILABLE: t(canCorrect ? 'nutrition.summaryAddMissing' : 'nutrition.summaryIncomplete'),
    }[summary.status];
    const complete = summary.status === 'COMPLETE';
    const accent = complete ? theme.colors.onSurfaceVariant : theme.colors.error;
    return (
      <View>
        <Divider />
        <List.Item
          testID='nutrition-row'
          title={t('nutrition.sheetTitle')}
          description={description}
          descriptionStyle={{color: accent}}
          style={styles.nutritionRow}
          left={(iconProps) =>
            <List.Icon {...iconProps} style={[iconProps.style, styles.flushLeft]} icon={complete ? 'fire' : 'alert-outline'} color={accent} />}
          right={(iconProps) => <List.Icon {...iconProps} icon="chevron-right" />}
          onPress={() => setNutritionOpen(true)} />
        <Divider />
      </View>
    );
  };

  const renderIngredientsSection = () => (
    <View style={styles.section}>
      <SectionTitle testID='ingredient-section-caption'>{t('screens.recipe.ingredients')}</SectionTitle>
      {props.recipe.neededIngredients.length === 0 ?
        <Text style={{color: theme.colors.onSurfaceVariant}}>{t('screens.recipe.noIngredients')}</Text> :
        <IngredientList
          ingredients={props.recipe.neededIngredients}
          servings={props.recipe.servings}
          scaledServings={props.scaledServings}
          enableServingScaling={true}
          checkedIngredients={ingredientChecklist.checked}
          onIngredientToggle={ingredientChecklist.toggle}
          onServingScaleChange={props.onScaledServingsChange}
        />}
    </View>
  );

  const renderStepsSection = () => (
    <View style={styles.section}>
      <SectionTitle testID='recipe-prepsteps-title'>{t('screens.recipe.preparationSteps')}</SectionTitle>
      {props.recipe.preparationSteps.length === 0 ?
        <Text style={{color: theme.colors.onSurfaceVariant}}>{t('screens.recipe.noSteps')}</Text> :
        props.recipe.preparationSteps.map((preparationStep, index) => (
          <React.Fragment key={index}>
            {index > 0 && <Divider />}
            <View style={styles.step}>
              <TextBullet value={(index + 1).toString()} />
              <Text style={styles.stepText}>{preparationStep}</Text>
            </View>
          </React.Fragment>
        ))}
    </View>
  );

  return (
    <AppScrollView contentContainerStyle={styles.scrollContent}>
      <View style={wide && CentralStyles.columns}>
        <View style={IMAGE_AREA_STYLE[windowSize]}>
          <RecipeImageViewPager style={IMAGE_STYLE[windowSize]} images={props.recipe.images} />
        </View>
        <View style={[wide ? CentralStyles.mainColumn : CentralStyles.contentContainer, styles.content]}>
          {renderFacts()}
          {props.note}
          {renderIngredientsSection()}
          {renderNutritionRow() ?? <Divider />}
          {renderStepsSection()}
          {props.footer}
        </View>
      </View>
      {nutritionOpen && props.recipe.nutrition &&
        props.nutrition?.renderSheet({
          summary: props.recipe.nutrition,
          scaledServings: props.scaledServings,
          onDismiss: () => setNutritionOpen(false),
          canCorrect: props.nutrition.canCorrect,
        })
      }
    </AppScrollView>
  );
};

// Across a phone, framed above the text, or beside it.
const IMAGE_AREA_STYLE: Record<WindowSize, StyleProp<ViewStyle>> = {
  narrow: undefined,
  medium: [CentralStyles.contentContainer, CentralStyles.framedImageArea],
  wide: CentralStyles.sideColumn,
};
const IMAGE_STYLE: Record<WindowSize, StyleProp<ViewStyle>> = {
  narrow: {height: 300},
  medium: CentralStyles.framedImage,
  wide: [{aspectRatio: 1, borderRadius: 16}, stickyOnWeb(24)],
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 12,
  },
  content: {
    gap: 18,
  },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  section: {
    gap: 8,
  },
  // Aligned with the ingredient rows above.
  nutritionRow: {
    paddingRight: 0,
  },
  flushLeft: {
    marginLeft: 0,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 4,
    paddingVertical: 10,
  },
  stepText: {
    flex: 1,
  },
});
