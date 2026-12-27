import React from 'react';
import {useTranslation} from 'react-i18next';
import {Text} from 'react-native-paper';
import {ShoppingRegular} from '../../api/types/shopping';
import {ShoppingIcon} from '../../components/shopping/ShoppingIcon';
import {useRhythmTexts} from '../../helper/shopping/rhythmTexts';
import {withPortal} from '../../helper/withPortal';
import {useIsOnline} from '../../offline/useIsOnline';
import {Popup, PopupButton} from '../../components/Popup';

interface Props {
  regular: ShoppingRegular;
  onDismiss: () => void;
  onAdd: () => void;
  onNotNow: () => void;
  onNever: () => void;
}

// Why a suggestion is there, and what to do with it. Putting it off needs the server, adding does not.
export const SuggestionDialog = withPortal(function SuggestionDialog(props: Props) {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  const texts = useRhythmTexts();
  const choose = (action: () => void) => () => {
    action();
    props.onDismiss();
  };
  return (
    <Popup title={props.regular.name} icon={<ShoppingIcon icon={props.regular.icon} aisle={props.regular.aisle} size={36} />}
      onDismiss={props.onDismiss}
      actions={<>
        <PopupButton disabled={!online} onPress={choose(props.onNever)}>{t('screens.shopping.suggestions.never')}</PopupButton>
        <PopupButton disabled={!online} onPress={choose(props.onNotNow)}>{t('screens.shopping.suggestions.notNow')}</PopupButton>
        <PopupButton mode="contained" icon="cart-plus" onPress={choose(props.onAdd)}>
          {t('screens.shopping.suggestions.add')}
        </PopupButton>
      </>}>
      {props.regular.everyDays !== null && <Text variant="bodyMedium">{texts.every(props.regular.everyDays)}</Text>}
      {props.regular.lastBoughtAt && <Text variant="bodyMedium">{texts.lastBought(props.regular.lastBoughtAt)}</Text>}
    </Popup>
  );
});
