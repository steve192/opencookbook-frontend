import {StackActions} from '@react-navigation/native';
import {MainNavigationProps} from './NavigationRoutes';
import {navigationRef} from './navigationRef';

/**
 * Leaves whatever page something was added on for the day it was added to.
 *
 * @param {string} day the day
 */
export const showDiaryDay = (day: string) => {
  const params: MainNavigationProps['OverviewScreen'] = {screen: 'DiaryScreen', params: {day}};
  navigationRef.dispatch(StackActions.popTo('OverviewScreen', params));
};
