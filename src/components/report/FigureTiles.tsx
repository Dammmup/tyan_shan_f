import { Card, SimpleGrid, Text } from '@mantine/core';

/** A few figures side by side: two in a row on a phone. */
export function FigureTiles({ figures }: { figures: Array<[label: string, value: string]> }) {
  return (
    <SimpleGrid cols={{ base: 2, sm: 3, md: 4 }} spacing="sm">
      {figures.map(([label, value]) => (
        <Card key={label} padding="sm" radius="md" withBorder bg="#faf7f1">
          <Text size="sm" c="#55625b">
            {label}
          </Text>
          <Text fw={700} fz={20} c="#143d34">
            {value}
          </Text>
        </Card>
      ))}
    </SimpleGrid>
  );
}
