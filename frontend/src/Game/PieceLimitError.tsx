import AntModal from '../components/AntModal';
import styled from 'styled-components';

/**
 * Shown when the player has covered the whole board but used more pieces than
 * the level's maximum (issue #143). Covering the board isn't enough on its own —
 * they have to finish within the piece budget — so this explains why the level
 * didn't pass and hints that combining pieces (before placing them) is the way
 * to get under the limit.
 */
const PieceLimitErrorModal = ({
  open,
  current,
  max,
  onClose,
}: {
  open: boolean;
  current: number;
  max: number;
  onClose: () => void;
}) => {
  const pieceWord = max === 1 ? 'piece' : 'pieces';
  return (
    <AntModal
      open={open}
      title="Too many pieces!"
      titleSize="small"
      onClose={onClose}
    >
      <Body>
        <p>
          You covered the whole board — nice! — but you used{' '}
          <strong>{current}</strong> pieces, and this level allows a maximum of{' '}
          <strong>{max}</strong> {pieceWord}. That's why it didn't pass.
        </p>
        <p>
          <strong>Hint:</strong> combine pieces together <em>before</em> placing
          them, so you fill the board with {max} {pieceWord} or fewer.
        </p>
      </Body>
    </AntModal>
  );
};

const Body = styled.div`
  p {
    margin: 0 0 12px;
  }
  p:last-child {
    margin-bottom: 0;
  }
`;

export default PieceLimitErrorModal;
