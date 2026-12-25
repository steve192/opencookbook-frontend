import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React from 'react';
import {useTranslation} from 'react-i18next';
import {IconBadge} from '../../components/IconBadge';
import {ListGroup} from '../../components/ListGroup';
import {ListRow} from '../../components/ListRow';
import {BaseNavigatorProps} from '../../navigation/NavigationRoutes';
import {TOOL_CATEGORIES, toolsOf} from '../../tools/registry';
import {PageFrame} from '../../components/PageFrame';
import {ToolsGate} from './ToolsGate';

type Props = NativeStackScreenProps<BaseNavigatorProps, 'ToolsOverviewScreen'>;

export const ToolsOverviewScreen = (props: Props) => {
  const {t} = useTranslation('translation');
  return (
    <ToolsGate>
      <PageFrame grouped>
        {TOOL_CATEGORIES.map((category) => (
          <ListGroup key={category} title={t(`tools.categories.${category}`)}>
            {toolsOf(category).map((tool) => (
              <ListRow
                key={tool.id}
                opensPage
                title={t(`tools.${tool.id}.name`)}
                description={t(`tools.${tool.id}.summary`)}
                left={<IconBadge icon={tool.icon} size={40} />}
                onPress={() => props.navigation.navigate('ToolScreen', {slug: tool.slug})} />
            ))}
          </ListGroup>
        ))}
      </PageFrame>
    </ToolsGate>
  );
};
