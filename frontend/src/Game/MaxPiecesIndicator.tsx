import styled from 'styled-components';

interface MaxPiecesIndicatorProps {
  /** How many puzzle pieces are currently in play (tray + board). */
  current: number;
  /** The maximum pieces allowed for this level (from levels.json). */
  max: number;
}

/**
 * Shown above the board (issue #143). Displays the number of puzzle pieces
 * currently in use versus the maximum allowed for the level. The count is
 * dynamic: splitting a piece raises it, combining lowers it. When the player
 * goes over the allowed maximum the counter turns red as a warning.
 */
function MaxPiecesIndicator({ current, max }: MaxPiecesIndicatorProps) {
  const overLimit = current > max;
  return (
    <Wrapper
      data-testid="max-pieces-indicator"
      $overLimit={overLimit}
      aria-label={`Maximum pieces: ${current} of ${max} used`}
    >
      <Label>Maximum Pieces:</Label>
      <Count data-testid="max-pieces-count">
        {current} / {max}
      </Count>
    </Wrapper>
  );
}

const Wrapper = styled.div<{ $overLimit: boolean }>`
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 8px;
  white-space: nowrap;
  font-weight: 600;
  line-height: 1;
  /* Dark teal matches the board border; red warns when over the limit. */
  color: ${({ $overLimit }) =>
    $overLimit ? 'hsl(0, 72%, 45%)' : 'hsl(178, 100%, 20%)'};

  @media (max-width: 750px) {
    font-size: 0.9rem;
    gap: 6px;
  }
`;

const Label = styled.span`
  font-size: 1.05rem;

  @media (max-width: 750px) {
    font-size: 0.9rem;
  }
`;

const Count = styled.span`
  font-size: 1.15rem;
  font-variant-numeric: tabular-nums;

  @media (max-width: 750px) {
    font-size: 1rem;
  }
`;

export default MaxPiecesIndicator;
